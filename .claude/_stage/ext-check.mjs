// Scene Image Maker — Emochi-style: one scene image per paragraph of each character message.
// Generates through GapGPT (gapgpt/qwen-image-2.1) or a local Stable Diffusion WebUI,
// proxied by the ton-scene-image server plugin.
import {
    eventSource,
    event_types,
    saveSettingsDebounced,
    generateQuietPrompt,
    getRequestHeaders,
} from '../../../../script.js';
import { extension_settings } from '../../../../scripts/extensions.js';
import { saveBase64AsFile } from '../../../../scripts/utils.js';

const MODULE_NAME = 'ton_scene_image';

const DEFAULT_SETTINGS = {
    enabled: true,
    apiUrl: 'http://127.0.0.1:7860',
    provider: 'gapgpt',
    gapgptApiUrl: 'https://api.gapgpt.ir/v1',
    gapgptModel: 'gpt-image-2',
    gapgptSize: 'auto',
    gapgptQuality: 'auto',
    gapgptStyle: 'anime illustration, 2D cel shading, clean lineart, vibrant colors, detailed background, not photorealistic, no 3D render',
    appearance: '',
    qualityPrefix: 'masterpiece, best quality, very aesthetic, absurdres, detailed background',
    negativePrompt: 'lowres, worst quality, bad quality, bad anatomy, text, watermark, signature, jpeg artifacts',
    width: 832,
    height: 1216,
    steps: 28,
    cfgScale: 6,
    sampler: 'Euler a',
    useLLM: false,
    auto: true,
    perParagraph: true,
    maxImages: 4,
    useContext: true,
};

function getSettings() {
    if (!extension_settings[MODULE_NAME]) {
        extension_settings[MODULE_NAME] = structuredClone(DEFAULT_SETTINGS);
    }
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
        if (extension_settings[MODULE_NAME][key] === undefined) {
            extension_settings[MODULE_NAME][key] = DEFAULT_SETTINGS[key];
        }
    }
    const settings = extension_settings[MODULE_NAME];
    // Only fill in a missing URL; never override the port the user configured.
    if (!settings.apiUrl) {
        settings.apiUrl = DEFAULT_SETTINGS.apiUrl;
        saveSettingsDebounced();
    }
    return settings;
}

const busy = new Set();
const busyP = new Set();

function context() {
    return SillyTavern.getContext();
}

// Resolve the character entry this message belongs to: match by name first (group chats),
// otherwise fall back to the character the chat is currently open for.
function charEntry(ctx, charName) {
    const chars = ctx.characters || [];
    const n = String(charName || '').trim().toLowerCase();
    if (n) {
        const byName = chars.find(c => String(c.name || '').trim().toLowerCase() === n);
        if (byName) return byName;
    }
    const id = ctx.characterId;
    if (Number.isInteger(id) && id >= 0) return chars[id] || null;
    return null;
}

// Per-character fixed appearance. The Soraya theme's "Character Appearance" section in the
// character editor stores it in the same places as the built-in Image Generation extension:
//   live:  extension_settings.sd.character_prompts[key] / character_negative_prompts[key]
//   card:  data.extensions.sd_character_prompt = { positive, negative }
// key = avatar filename without extension. Precedence: live -> card -> panel default.
function resolveAppearance(s, charName) {
    const ctx = context();
    const ch = charEntry(ctx, charName);
    const key = ch?.avatar ? String(ch.avatar).replace(/\.[^/.]+$/, '') : '';
    const sd = extension_settings.sd || {};
    const shared = ch?.data?.extensions?.sd_character_prompt || {};

    let positive = (key && sd.character_prompts?.[key]) || '';
    if (!positive && typeof shared.positive === 'string') positive = shared.positive;
    if (!positive) positive = s.appearance || '';

    let negative = (key && sd.character_negative_prompts?.[key]) || '';
    if (!negative && typeof shared.negative === 'string') negative = shared.negative;
    if (!negative) negative = s.negativePrompt || '';

    return {
        key,
        positive: sanitizeForTags(positive),
        negative: String(negative).trim(),
        source: (key && sd.character_prompts?.[key]) ? 'live'
            : (typeof shared.positive === 'string' && shared.positive ? 'card' : 'panel'),
    };
}

function randomSeed() {
    return Math.floor(Math.random() * 1_000_000_000);
}

// Image models listed on GapGPT's pricing page (type=image).
const GAPGPT_IMAGE_MODELS = [
    'gpt-image-2',
    'gpt-image-2.5-flare',
    'gpt-image-2.5-sunburst',
    'gpt-image-2.6-flare',
    'gpt-image-2.6-sunburst',
    'gpt-image-1-mini',
    'gemini-2.5-flash-image',
    'gemini-3.1-flash-lite-image',
    'gemini-3-pro-image-preview',
    'gapgpt/qwen-image-2.1',
];

// Native presets per model family; the closest aspect ratio to the configured width/height wins.
const QWEN_SIZES = [[1328, 1328], [1472, 1140], [1140, 1472], [1664, 928], [928, 1664]];
const GPT_IMAGE_SIZES = [[1024, 1024], [1536, 1024], [1024, 1536]];

function resolveGapgptSize(s) {
    const custom = String(s.gapgptSize || '').trim();
    if (custom && custom.toLowerCase() !== 'auto') return custom;
    const model = String(s.gapgptModel || '').toLowerCase();
    // Gemini image models take the aspect ratio from the prompt, not a size parameter.
    if (model.startsWith('gemini')) return null;
    const w = Number(s.width) || 832;
    const h = Number(s.height) || 1216;
    const ratio = w / h;
    const presets = model.startsWith('gpt-image') ? GPT_IMAGE_SIZES : QWEN_SIZES;
    let best = presets[0];
    let bestDiff = Infinity;
    for (const size of presets) {
        const diff = Math.abs(Math.log((size[0] / size[1]) / ratio));
        if (diff < bestDiff) {
            bestDiff = diff;
            best = size;
        }
    }
    return `${best[0]}x${best[1]}`;
}

function stripMarkdown(text) {
    return String(text || '')
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/\*\*([^*]*)\*\*/g, '$1')
        .replace(/\*([^*]*)\*/g, '$1')
        .replace(/"([^"]*)"/g, '$1')
        .replace(/!\[.*?\]\(.*?\)/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function sanitizeForTags(text) {
    return String(text || '')
        .replace(/[{}()\[\]<>"'`~#^\\|_*]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

// Split raw message into blocks: blank-line separated, and HR (*** / ---) lines as their own blocks.
function splitRawBlocks(text) {
    return String(text || '')
        .split(/\n\s*\n/)
        .flatMap(b => b.split(/^[\s]*[*-]{3,}[\s]*$/m));
}

function isImageBlock(b) {
    return /^!\[scene\]\([^)]*\)$/.test(String(b).trim());
}

function isTextBlock(b) {
    return !isImageBlock(b) && stripMarkdown(b).length > 0;
}

// Split a message into text paragraphs (scene-image markdown stripped).
function splitParagraphs(text) {
    return splitRawBlocks(text)
        .map(p => p.trim())
        .filter(p => isTextBlock(p));
}

async function summarizeWithLLM(messageText, charName) {
    try {
        const prompt = [
            'You are an image prompt generator. Convert the following roleplay message into a concise Danbooru-style image prompt.',
            'Output ONLY comma-separated tags (subject, expression, pose, clothing, setting, lighting).',
            'No sentences, no explanations. Keep the main character appearance stable.',
            `Character name: ${charName}`,
            `Message: ${messageText.slice(0, 1500)}`,
        ].join('\n');
        const result = await generateQuietPrompt({ quietPrompt: prompt, responseLength: 200 });
        if (result && typeof result === 'string' && result.trim().length > 5) {
            return sanitizeForTags(result.trim());
        }
    } catch (e) {
        console.debug('[ton-scene-image] LLM summarize failed, fallback to raw text', e);
    }
    return null;
}

async function generateImage(paragraphText, charName, contextText) {
    const s = getSettings();

    let sceneTags;
    if (s.useLLM) {
        sceneTags = await summarizeWithLLM(paragraphText, charName);
    }
    if (!sceneTags) {
        // Fallback: use the paragraph as a natural-language prompt (Illustrious understands this)
        sceneTags = stripMarkdown(paragraphText).slice(0, 300);
    }
    if (!sceneTags) return null;

    // Previous paragraph (or previous message tail) as scene context for continuity
    let contextTags = '';
    if (s.useContext && contextText) {
        contextTags = stripMarkdown(contextText).slice(0, 140);
    }

    const look = resolveAppearance(s, charName);
    const appearance = look.positive;
    const isGapgpt = s.provider === 'gapgpt';
    let payload;
    let requestBody;

    if (isGapgpt) {
        // Qwen-Image prefers natural language; SD tag prefixes and negative prompts do not apply.
        const promptParts = [];
        if (s.gapgptStyle) promptParts.push(s.gapgptStyle);
        if (appearance) promptParts.push(appearance);
        if (contextTags) promptParts.push(`earlier scene: ${contextTags}`);
        promptParts.push(sceneTags);
        let prompt = promptParts.join('. ');
        if (look.negative) prompt += `. Avoid: ${look.negative}`;
        const model = s.gapgptModel || 'gpt-image-2';
        payload = { model, prompt, n: 1 };
        const size = resolveGapgptSize(s);
        if (size) payload.size = size;
        const quality = String(s.gapgptQuality || '').trim();
        if (model.startsWith('gpt-image') && quality && quality !== 'auto') payload.quality = quality;
        requestBody = { provider: 'gapgpt', apiUrl: s.gapgptApiUrl, payload };
        console.debug('[ton-scene-image] gapgpt prompt:', prompt.slice(0, 400), 'size=' + (payload.size || 'auto'));
    } else {
        const parts = [];
        if (s.qualityPrefix) parts.push(s.qualityPrefix);
        if (appearance) parts.push(appearance);
        if (contextTags) parts.push(`earlier scene: ${contextTags}`);
        parts.push(sceneTags);
        payload = {
            prompt: parts.join(', '),
            negative_prompt: look.negative,
            width: Number(s.width) || 832,
            height: Number(s.height) || 1216,
            steps: Number(s.steps) || 28,
            cfg_scale: Number(s.cfgScale) || 6,
            sampler_name: s.sampler || 'Euler a',
            seed: randomSeed(),
        };
        requestBody = { provider: 'sd', apiUrl: s.apiUrl, payload };
        console.debug('[ton-scene-image] sd prompt:', parts.join(', ').slice(0, 400));
    }
    console.debug('[ton-scene-image] fixed appearance:', look.key || '(no character)', 'source=' + look.source, '->', appearance.slice(0, 200) || '(empty)');

    const response = await fetch('/api/plugins/ton-scene-image/txt2img', {
        method: 'POST',
        headers: getRequestHeaders(),
        body: JSON.stringify(requestBody),
    });
    if (!response.ok) {
        const err = await response.text().catch(() => '');
        if (/model_not_found/.test(err)) {
            throw new Error('کلید فعلی GapGPT به مدل انتخاب‌شده دسترسی ندارد. یک کلید API از پنل گپ‌جی‌پی‌تی که به این مدل دسترسی دارد وارد کنید، یا مدل را به gpt-image-2 تغییر دهید.');
        }
        throw new Error(`txt2img failed (${response.status}): ${err.slice(0, 200)}`);
    }
    const data = await response.json();
    if (!data.images || !data.images[0]) {
        throw new Error(isGapgpt ? 'GapGPT تصویری برنگرداند.' : 'Empty response from SD WebUI');
    }
    return data.images[0]; // base64 png
}

async function saveImage(base64) {
    try {
        const res = await saveBase64AsFile(base64, 'ton-scene-image', `scene-${Date.now()}`, 'png');
        return typeof res === 'string' ? res : (res?.filename || res?.path || null);
    } catch (e) {
        console.warn('[ton-scene-image] saveBase64AsFile failed, using data URL', e);
        return null;
    }
}

function hasSceneImage(entry) {
    return /!\[scene\]\(/i.test(String(entry?.mes || ''));
}

// Insert an <img> element after the matching rendered <p> in the message block.
function insertImagesIntoDom(mesId, urls) {
    const block = document.querySelector(`#chat .mes[mesid="${mesId}"]`);
    if (!block) return;
    const prose = block.querySelector('.mes_text .prose') || block.querySelector('.mes_text');
    if (!prose) return;
    const paras = [...prose.children].filter(el => el.tagName === 'P' || el.tagName === 'BLOCKQUOTE' || el.tagName === 'DIV');
    const targets = paras.length >= urls.length ? paras : [prose];
    urls.forEach((url, i) => {
        const wrap = document.createElement('div');
        wrap.className = 'ton-scene-image-wrap';
        wrap.innerHTML = `<img class="ton-scene-image" src="${url}" alt="scene">`;
        const anchor = targets[Math.min(i, targets.length - 1)];
        anchor.after(wrap);
    });
}

async function handleMessage(mesId) {
    const s = getSettings();
    if (!s.enabled || !s.auto) return;
    await generateForMessage(mesId, s);
}

async function generateForMessage(mesId, s) {
    const ctx = context();
    const entry = ctx.chat?.[mesId];
    if (!entry || entry.is_user || entry.is_system) return;
    if (busy.has(mesId)) return;
    if (hasSceneImage(entry)) return; // already generated; use the camera button to regenerate

    busy.add(mesId);
    try {
        const charName = entry.name || ctx.name2 || '';
        // Strip any previously embedded images, then split into paragraphs
        const cleanText = String(entry.mes || '').replace(/!\[scene\]\([^)]*\)\n*/g, '').trim();
        let paragraphs = splitParagraphs(cleanText);
        if (!paragraphs.length) {
            toastr.warning('متن پیام خالی است.', 'Scene Image Maker');
            return;
        }
        const maxImages = Math.max(1, Number(s.maxImages) || 4);
        if (s.perParagraph) {
            paragraphs = paragraphs.slice(0, maxImages);
        } else {
            paragraphs = [cleanText.slice(0, 1200)];
        }

        // Tail paragraph of the previous character message, used as context for the first paragraph
        let prevMsgTail = '';
        if (s.perParagraph && s.useContext) {
            for (let i = mesId - 1; i >= 0 && i >= mesId - 4; i--) {
                const prev = ctx.chat[i];
                if (!prev || prev.is_user || prev.is_system) continue;
                const prevParas = splitParagraphs(prev.mes);
                if (prevParas.length) {
                    prevMsgTail = prevParas[prevParas.length - 1];
                    break;
                }
            }
        }

        const urls = [];
        for (let i = 0; i < paragraphs.length; i++) {
            const label = paragraphs.length > 1 ? `تصویر بند ${i + 1} از ${paragraphs.length}...` : 'در حال ساخت تصویر صحنه...';
            toastr.info(label, 'Scene Image Maker', { timeOut: 0, preventDuplicates: true, id: 'ton-scene-image-toast' });
            const context = i > 0 ? paragraphs[i - 1] : prevMsgTail;
            const base64 = await generateImage(paragraphs[i], charName, context);
            if (!base64) { urls.push(null); continue; }
            const path = await saveImage(base64);
            urls.push(path ?? `data:image/png;base64,${base64}`);
        }

        // Rebuild message text: paragraph, then its image, etc.
        let newMes = '';
        for (let i = 0; i < paragraphs.length; i++) {
            newMes += paragraphs[i];
            if (urls[i]) newMes += `\n\n![scene](${urls[i]})`;
            newMes += '\n\n';
        }
        // Append untouched tail paragraphs (beyond maxImages) if per-paragraph slicing dropped them
        if (s.perParagraph) {
            const all = splitParagraphs(cleanText);
            if (all.length > paragraphs.length) {
                newMes += all.slice(paragraphs.length).join('\n\n');
            }
        }
        entry.mes = newMes.trim();

        await ctx.saveChat();
        insertImagesIntoDom(mesId, urls.filter(Boolean));
        toastr.success('تصویر(های) صحنه ساخته شد.', 'Scene Image Maker', { id: 'ton-scene-image-toast' });
    } catch (e) {
        console.error('[ton-scene-image]', e);
        toastr.error(String(e.message || e), 'Scene Image Maker', { id: 'ton-scene-image-toast' });
    } finally {
        busy.delete(mesId);
    }
}

// Tail paragraph of the previous character message, used as context for the first paragraph
function prevCharTailPara(ctx, mesId) {
    for (let i = mesId - 1; i >= 0 && i >= mesId - 4; i--) {
        const prev = ctx.chat[i];
        if (!prev || prev.is_user || prev.is_system) continue;
        const prevParas = splitParagraphs(prev.mes);
        if (prevParas.length) return prevParas[prevParas.length - 1];
    }
    return '';
}

// Insert (or replace) the scene image markdown after the idx-th text block of the raw message.
function insertSceneAfterBlock(rawMes, paraIndex, url) {
    const blocks = splitRawBlocks(rawMes);
    const out = [];
    let textIdx = -1;
    let inserted = false;
    for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (isTextBlock(b)) textIdx++;
        out.push(b);
        if (!inserted && isTextBlock(b) && textIdx === paraIndex) {
            const next = blocks[i + 1];
            if (next && isImageBlock(next)) {
                i++; // replace the first existing image block
            }
            out.push(`![scene](${url})`);
            inserted = true;
        }
    }
    if (!inserted) out.push(`![scene](${url})`);
    return out.filter(b => b.trim()).join('\n\n');
}

// Per-paragraph camera button, placed next to the theme's per-paragraph copy button
function textParagraphs(mesText) {
    return [...mesText.querySelectorAll(':scope > p')]
        .filter(p => p.textContent.trim() && !p.querySelector(':scope > img'));
}

async function handleParagraphClick(p) {
    const s = getSettings();
    if (!s.enabled) {
        toastr.warning('افزونه غیرفعال است؛ از پنل تنظیمات فعالش کنید.', 'Scene Image Maker');
        return;
    }
    const block = p.closest('.mes');
    const mesId = Number(block.getAttribute('mesid'));
    const ctx = context();
    const entry = ctx.chat?.[mesId];
    if (!entry) return;
    const mesText = p.parentElement;
    const paras = textParagraphs(mesText);
    const idx = paras.indexOf(p);
    if (idx < 0) return;
    const key = `${mesId}:${idx}`;
    if (busyP.has(key) || busy.has(mesId)) return;

    const textBlocks = splitParagraphs(entry.mes);
    const paraText = textBlocks[idx];
    if (!paraText) return;

    busyP.add(key);
    try {
        toastr.info('در حال ساخت تصویر این بند...', 'Scene Image Maker', { timeOut: 0, preventDuplicates: true, id: 'ton-scene-image-toast' });
        const contextText = s.useContext ? (idx > 0 ? textBlocks[idx - 1] : prevCharTailPara(ctx, mesId)) : '';
        const base64 = await generateImage(paraText, entry.name || ctx.name2 || '', contextText);
        if (!base64) throw new Error('پرامپت خالی است.');
        const path = await saveImage(base64);
        const url = path ?? `data:image/png;base64,${base64}`;

        entry.mes = insertSceneAfterBlock(entry.mes, idx, url);
        await ctx.saveChat();

        // DOM: replace the wrap right after this paragraph, or insert a new one
        const next = p.nextElementSibling;
        if (next && next.classList.contains('ton-scene-image-wrap')) {
            next.querySelector('img')?.setAttribute('src', url);
        } else {
            const wrap = document.createElement('div');
            wrap.className = 'ton-scene-image-wrap';
            wrap.innerHTML = `<img class="ton-scene-image" src="${url}" alt="scene">`;
            p.after(wrap);
        }
        toastr.success('تصویر این بند ساخته شد.', 'Scene Image Maker', { id: 'ton-scene-image-toast' });
    } catch (e) {
        console.error('[ton-scene-image] paragraph', e);
        toastr.error(String(e.message || e), 'Scene Image Maker', { id: 'ton-scene-image-toast' });
    } finally {
        busyP.delete(key);
    }
}

function decorateParagraphButtons() {
    document.querySelectorAll('#chat .mes[is_user="false"] .mes_text > p').forEach(p => {
        if (p.querySelector(':scope > .ton-pscene-tools')) return;
        const tools = p.querySelector(':scope > .ton-ptools');
        if (!tools) return; // wait for the theme to decorate this paragraph
        if (!p.textContent.trim()) return;
        const wrap = document.createElement('span');
        wrap.className = 'ton-pscene-tools';
        wrap.contentEditable = 'false';
        const btn = document.createElement('button');
        btn.title = 'ساخت تصویر این بند';
        btn.innerHTML = '<i class="fa-solid fa-camera-retro"></i>';
        btn.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); handleParagraphClick(p); });
        wrap.appendChild(btn);
        tools.after(wrap);
    });
}

let decorateTimer = null;
function scheduleDecorate() {
    clearTimeout(decorateTimer);
    decorateTimer = setTimeout(decorateParagraphButtons, 250);
}

// Per-message button: generate/regenerate images manually
function injectButtons() {
    const blocks = document.querySelectorAll('#chat .mes:not(.ton-scene-btn-added)');
    for (const block of blocks) {
        if (block.getAttribute('is_user') === 'true' || block.getAttribute('is_system') === 'true') {
            block.classList.add('ton-scene-btn-added');
            continue;
        }
        const bar = block.querySelector('.mes_buttons');
        if (!bar) continue;
        block.classList.add('ton-scene-btn-added');
        const mesId = Number(block.getAttribute('mesid'));
        const btn = document.createElement('div');
        btn.classList.add('mes_button', 'ton-scene-btn', 'fa-solid', 'fa-camera-retro');
        btn.title = 'ساخت/بازسازی تصویر بندها';
        btn.addEventListener('click', async () => {
            const s = getSettings();
            if (!s.enabled) {
                toastr.warning('افزونه غیرفعال است؛ از پنل تنظیمات فعالش کنید.', 'Scene Image Maker');
                return;
            }
            const entry = context().chat?.[mesId];
            if (entry && hasSceneImage(entry)) {
                // Regenerate: remove old scene images first
                entry.mes = String(entry.mes).replace(/!\[scene\]\([^)]*\)\n*/g, '').trim();
                await context().saveChat();
                const oldWraps = document.querySelectorAll(`#chat .mes[mesid="${mesId}"] .ton-scene-image-wrap`);
                oldWraps.forEach(el => el.remove());
            }
            busy.delete(mesId);
            await generateForMessage(mesId, s);
        });
        bar.appendChild(btn);
        // Keep it right next to the copy button
        const copyBtn = bar.querySelector('.mes_copy');
        if (copyBtn) copyBtn.after(btn);
    }
}

const observer = new MutationObserver(() => { injectButtons(); scheduleDecorate(); });

// Settings UI
function addSettingsUI() {
    const s = getSettings();
    const html = `
    <div class="ton-scene-image-settings">
        <div class="inline-drawer">
            <div class="inline-drawer-toggle inline-drawer-header">
                <b>Scene Image Maker</b>
                <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
            </div>
            <div class="inline-drawer-content">
                <label class="checkbox_label">
                    <input id="ton_scene_enabled" type="checkbox" ${s.enabled ? 'checked' : ''}>
                    <span>فعال باشد</span>
                </label>
                <label class="checkbox_label">
                    <input id="ton_scene_auto" type="checkbox" ${s.auto ? 'checked' : ''}>
                    <span>ساخت خودکار برای پیام‌های جدید شخصیت</span>
                </label>
                <label class="checkbox_label">
                    <input id="ton_scene_perpara" type="checkbox" ${s.perParagraph ? 'checked' : ''}>
                    <span>یک تصویر برای هر بند (مثل Emochi)</span>
                </label>
                <label>حداکثر تصویر برای هر پیام:</label>
                <input id="ton_scene_maximg" class="text_pole" type="number" min="1" max="8" value="${s.maxImages}">
                <label class="checkbox_label">
                    <input id="ton_scene_context" type="checkbox" ${s.useContext ? 'checked' : ''}>
                    <span>لحاظ کردن بند قبلی به‌عنوان زمینهٔ صحنه</span>
                </label>
                <label class="checkbox_label">
                    <input id="ton_scene_usellm" type="checkbox" ${s.useLLM ? 'checked' : ''}>
                    <span>خلاصه‌سازی پرامپت با LLM (پیشنهاد می‌شود خاموش بماند)</span>
                </label>
                <label>سرویس تصویرسازی:</label>
                <select id="ton_scene_provider" class="text_pole">
                    <option value="gapgpt" ${s.provider === 'gapgpt' ? 'selected' : ''}>GapGPT — qwen-image-2.1</option>
                    <option value="sd" ${s.provider === 'sd' ? 'selected' : ''}>Stable Diffusion WebUI (محلی)</option>
                </select>
                <div class="ton-scene-gapgpt">
                    <label>آدرس API گپ‌جی‌پی‌تی:</label>
                    <input id="ton_scene_gapurl" class="text_pole" type="text" value="${s.gapgptApiUrl}">
                    <label>مدل تصویر:</label>
                    <input id="ton_scene_gapmodel" class="text_pole" type="text" list="ton_scene_gapmodel_list" value="${s.gapgptModel}">
                    <datalist id="ton_scene_gapmodel_list">${GAPGPT_IMAGE_MODELS.map(m => `<option value="${m}"></option>`).join('')}</datalist>
                    <label>اندازه (auto یا مثلاً 1024x1536):</label>
                    <input id="ton_scene_gapsize" class="text_pole" type="text" value="${s.gapgptSize}">
                    <label>کیفیت (فقط مدل‌های gpt-image):</label>
                    <select id="ton_scene_gapquality" class="text_pole">
                        <option value="auto" ${s.gapgptQuality === 'auto' ? 'selected' : ''}>auto</option>
                        <option value="low" ${s.gapgptQuality === 'low' ? 'selected' : ''}>low</option>
                        <option value="medium" ${s.gapgptQuality === 'medium' ? 'selected' : ''}>medium</option>
                        <option value="high" ${s.gapgptQuality === 'high' ? 'selected' : ''}>high</option>
                    </select>
                    <label>سبک تصویر (به ابتدای پرامپت اضافه می‌شود):</label>
                    <textarea id="ton_scene_gapstyle" class="text_pole textarea_compact" rows="2">${s.gapgptStyle}</textarea>
                    <label>کلید API گپ‌جی‌پی‌تی (اگر کلید پیش‌فرض به مدل دسترسی ندارد):</label>
                    <div class="ton-scene-keyrow">
                        <input id="ton_scene_gapkey" class="text_pole" type="password" placeholder="sk-...">
                        <div id="ton_scene_savekey" class="menu_button">ذخیره کلید</div>
                    </div>
                    <div class="ton-scene-keystatus"></div>
                    <div class="ton-scene-hint">کلید فقط روی سرور ذخیره می‌شود (plugins/ton-scene-image/gapgpt-key.txt) و به مرورگر برنمی‌گردد.</div>
                </div>
                <label>ظاهر ثابت پیش‌فرض — فقط وقتی کاراکتر در Advanced Definitions ظاهر ثابت نداشته باشد استفاده می‌شود:</label>
                <textarea id="ton_scene_appearance" class="text_pole textarea_compact" rows="3" placeholder="1girl, hijab, blue eyes, freckles, long eyelashes">${s.appearance}</textarea>
                <div class="ton-scene-sd">
                    <label>آدرس SD WebUI:</label>
                    <input id="ton_scene_apiurl" class="text_pole" type="text" value="${s.apiUrl}">
                    <label>پیشوند کیفیت:</label>
                    <input id="ton_scene_quality" class="text_pole" type="text" value="${s.qualityPrefix}">
                    <label>نگاتیو پرامپت:</label>
                    <textarea id="ton_scene_negative" class="text_pole textarea_compact" rows="2">${s.negativePrompt}</textarea>
                    <div class="ton-scene-grid">
                        <div><label>عرض</label><input id="ton_scene_width" class="text_pole" type="number" value="${s.width}"></div>
                        <div><label>ارتفاع</label><input id="ton_scene_height" class="text_pole" type="number" value="${s.height}"></div>
                        <div><label>Steps</label><input id="ton_scene_steps" class="text_pole" type="number" value="${s.steps}"></div>
                        <div><label>CFG</label><input id="ton_scene_cfg" class="text_pole" type="number" step="0.5" value="${s.cfgScale}"></div>
                    </div>
                    <label>Sampler:</label>
                    <input id="ton_scene_sampler" class="text_pole" type="text" value="${s.sampler}">
                </div>
                <div class="ton-scene-test">
                    <div id="ton_scene_test_button" class="menu_button">تست اتصال</div>
                </div>
                <div class="ton-scene-test-result"></div>
            </div>
        </div>
    </div>`;
    $('#extensions_settings2').append(html);

    const save = () => {
        s.enabled = $('#ton_scene_enabled').prop('checked');
        s.auto = $('#ton_scene_auto').prop('checked');
        s.perParagraph = $('#ton_scene_perpara').prop('checked');
        s.maxImages = Number($('#ton_scene_maximg').val()) || 4;
        s.useContext = $('#ton_scene_context').prop('checked');
        s.useLLM = $('#ton_scene_usellm').prop('checked');
        s.provider = $('#ton_scene_provider').val() === 'sd' ? 'sd' : 'gapgpt';
        s.gapgptApiUrl = $('#ton_scene_gapurl').val().trim() || DEFAULT_SETTINGS.gapgptApiUrl;
        s.gapgptModel = $('#ton_scene_gapmodel').val().trim() || DEFAULT_SETTINGS.gapgptModel;
        s.gapgptSize = $('#ton_scene_gapsize').val().trim() || 'auto';
        s.gapgptQuality = $('#ton_scene_gapquality').val() || 'auto';
        s.gapgptStyle = $('#ton_scene_gapstyle').val().trim();
        s.apiUrl = $('#ton_scene_apiurl').val().trim() || DEFAULT_SETTINGS.apiUrl;
        s.appearance = $('#ton_scene_appearance').val().trim();
        s.qualityPrefix = $('#ton_scene_quality').val().trim();
        s.negativePrompt = $('#ton_scene_negative').val().trim();
        s.width = Number($('#ton_scene_width').val()) || 832;
        s.height = Number($('#ton_scene_height').val()) || 1216;
        s.steps = Number($('#ton_scene_steps').val()) || 28;
        s.cfgScale = Number($('#ton_scene_cfg').val()) || 6;
        s.sampler = $('#ton_scene_sampler').val().trim() || 'Euler a';
        saveSettingsDebounced();
    };
    $('.ton-scene-image-settings').on('input change', 'input, textarea, select', save);

    const applyProviderVisibility = () => {
        const isGapgpt = s.provider !== 'sd';
        $('.ton-scene-gapgpt').toggle(isGapgpt);
        $('.ton-scene-sd').toggle(!isGapgpt);
    };
    $('#ton_scene_provider').on('change', () => {
        save();
        applyProviderVisibility();
    });
    applyProviderVisibility();

    $('#ton_scene_savekey').on('click', async () => {
        const key = String($('#ton_scene_gapkey').val() || '').trim();
        const $status = $('.ton-scene-keystatus');
        if (!key) {
            $status.text('کلید را وارد کنید.');
            return;
        }
        try {
            const resp = await fetch('/api/plugins/ton-scene-image/setkey', {
                method: 'POST',
                headers: getRequestHeaders(),
                body: JSON.stringify({ key }),
            });
            const data = await resp.json();
            if (resp.ok && data.ok) {
                $status.text('کلید ذخیره شد.');
                $('#ton_scene_gapkey').val('');
            } else {
                $status.text('خطا: ' + (data.error || resp.status));
            }
        } catch (e) {
            $status.text('خطا: ' + e.message);
        }
    });

    $('#ton_scene_test_button').on('click', async () => {
        save();
        const $res = $('.ton-scene-test-result').html('<i class="fa-solid fa-spinner fa-spin"></i> تست...');
        try {
            const body = s.provider === 'gapgpt'
                ? { provider: 'gapgpt', apiUrl: s.gapgptApiUrl, model: s.gapgptModel }
                : { provider: 'sd', apiUrl: s.apiUrl };
            const resp = await fetch('/api/plugins/ton-scene-image/test', {
                method: 'POST',
                headers: getRequestHeaders(),
                body: JSON.stringify(body),
            });
            const data = await resp.json();
            if (resp.ok && data.ok) {
                const warning = data.warning ? `<div style="opacity:0.75;margin-top:4px;">${data.warning}</div>` : '';
                const available = Array.isArray(data.imageModels) && data.imageModels.length
                    ? `<div style="opacity:0.8;margin-top:4px;">مدل‌های قابل دسترس کلید: ${data.imageModels.join(', ')}</div>`
                    : '';
                $res.html(`<span style="color:var(--green);">متصل شد. مدل: ${data.model || 'نامشخص'}</span>${available}${warning}`);
            } else {
                $res.html(`<span style="color:var(--fullRed);">اتصال ناموفق: ${data.error || resp.status}</span>`);
            }
        } catch (e) {
            $res.html(`<span style="color:var(--fullRed);">خطا: ${e.message}</span>`);
        }
    });
}

jQuery(() => {
    addSettingsUI();

    // Auto-generate after the character message is fully generated and rendered
    if (event_types.CHARACTER_MESSAGE_RENDERED) {
        eventSource.on(event_types.CHARACTER_MESSAGE_RENDERED, (mesId) => {
            setTimeout(() => handleMessage(Number(mesId)), 300);
        });
    }
    if (event_types.MESSAGE_RECEIVED) {
        eventSource.on(event_types.MESSAGE_RECEIVED, (mesId) => setTimeout(() => handleMessage(Number(mesId)), 800));
    }
    if (event_types.CHAT_CHANGED) {
        eventSource.on(event_types.CHAT_CHANGED, () => {
            setTimeout(injectButtons, 300);
            setTimeout(decorateParagraphButtons, 600);
        });
    }

    injectButtons();
    decorateParagraphButtons();
    const chatEl = document.getElementById('chat');
    if (chatEl) observer.observe(chatEl, { childList: true, subtree: true });

    console.debug('[ton-scene-image] extension loaded (per-paragraph v1.3)');
});
