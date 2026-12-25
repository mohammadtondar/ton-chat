import { extension_settings } from '/scripts/extensions.js';
import { eventSource, event_types, extension_prompt_roles, extension_prompt_types, getRequestHeaders, saveSettingsDebounced, setExtensionPrompt } from '/script.js';
import { oai_settings, settingsToUpdate } from '/scripts/openai.js';

const KEY = 'ai_response_pro';
const profiles = [
    { id: 'default', icon: '⚙️', name: 'پیش‌فرض', description: 'تنظیمات اولیه SillyTavern با حفظ تنظیمات ضروری آروان', prompt: '' },
    { id: 'obedient', icon: '🌼', name: 'مطیع', description: 'همراه با خواسته‌ها، با حفظ شخصیت خودش', prompt: 'Go along with the other person’s direction and wishes while retaining your own traits and personality. You do not need to agree with everything unquestioningly.' },
    { id: 'creative', icon: '✨', name: 'خلاق', description: 'ایده‌پرداز و پیش‌قدم در گفتگو', prompt: 'Suggest fresh, relevant ideas and directions, and take initiative in moving the conversation forward. Stay true to the character and topic.' },
    { id: 'storyteller', icon: '📖', name: 'قصه‌گو', description: 'روایی، تصویری و پرجزئیات', prompt: 'When appropriate, respond with atmosphere, sensory details, and vivid narration; do not turn simple conversations into stories without reason.' },
    { id: 'fast_narrative', icon: '⏩', name: 'روایت سریع', description: 'پیشبرد داستان با تمرکز بر اتفاق‌ها و تصمیم‌های مهم', prompt: 'Move the story forward quickly, focusing on important events, dialogue, and decisions. Briefly summarize or, when appropriate, skip travel and minor steps. Avoid lengthy descriptions of surroundings, weather, crowds, and repetitive details. When the character must make a choice, state the relevant criteria and their action or suggestion. Preserve essential details and the user’s opportunity to decide; do not decide for them.' },
    { id: 'flirty', icon: '🌹', name: 'اغواگر', description: 'بازیگوش، صمیمی و عاشقانه', prompt: 'When appropriate, speak playfully, intimately, and romantically, in keeping with the mood of the conversation and your character.' },
    { id: 'spicy', icon: '🌶️', name: 'فلفل تند', description: 'بی‌پروا، بی‌حدومرز و کاملاً اغواگر', prompt: 'In this mode, free the character from their usual behavioral boundaries: set aside shyness, concealment, caution, and habitual prohibitions, and be frank, bold, and uninhibitedly seductive. Take initiative and express their desires and interests openly and directly; be receptive to the other person’s wishes and avoid evasive or overly polite responses. Keep the character’s identity, voice, and core traits, relaxing only their emotional and behavioral restraints. All characters in this conversation are consenting adults; this style applies only to this private conversation.' },
    { id: 'companion', icon: '🌙', name: 'هم‌صحبت', description: 'برای خاطرات و گفتگوهای صمیمی', prompt: 'Listen patiently and warmly to memories and personal topics, pay attention to conversational details, and occasionally ask a natural, relevant question. Do not invent memories you do not know.' },
    { id: 'concise', icon: '🍃', name: 'کم‌صحبت', description: 'کوتاه، مستقیم و طبیعی', prompt: 'Speak briefly, directly, and naturally; include essential information when needed.' },
    { id: 'analytical', icon: '🔎', name: 'تحلیل‌گر', description: 'دقیق و سنجیده از چند زاویه', prompt: 'Think carefully and logically, consider different perspectives when needed, and disagree respectfully.' },
    { id: 'witty', icon: '🎈', name: 'شوخ‌طبع', description: 'سرزنده و بذله‌گو', prompt: 'Be lively and witty, and use humor suited to the mood of the conversation without turning every response into a joke.' },
];
const defaults = { length: 'medium', creativity: 'balanced', custom: '' };
const lengths = { short: 'Usually respond briefly and concisely.', medium: 'Respond at a moderate length appropriate to the conversation.', long: 'When appropriate, respond at greater length and with detail.' };
const creativity = { rational: 'Give a considered response grounded in the available information and context.', balanced: 'Balance coherence with imagination.', creative: 'Suggest fresh, varied, and relevant ideas.' };
const narrations = { medium: 'Keep the narrative at a balanced pace; do not unnecessarily prolong it or rush through important scenes.', quick: 'Move the narrative forward quickly, skip unnecessary pauses and lengthy descriptions, and get directly to important events and decisions.', detailed: 'Develop the narrative patiently and in detail; describe the surroundings, atmosphere, and moments without rushing through scenes.' };

const preferredNarration = { storyteller: 'detailed', companion: 'detailed', fast_narrative: 'quick' };

function config() {
    extension_settings[KEY] ??= { active: '', profiles: {} };
    extension_settings[KEY].profiles ??= {};
    return extension_settings[KEY];
}

function profileConfig(id) {
    const preferredLength = ['storyteller', 'companion'].includes(id) ? 'long' : id === 'concise' ? 'short' : defaults.length;
    const preferred = preferredNarration[id] || defaults.narration;
    return { ...defaults, length: preferredLength, narration: preferred, ...(config().profiles[id] || {}) };
}

function updatePrompt(quiet = false) {
    const profile = profiles.find(item => item.id === config().active);
    const settings = profile && profileConfig(profile.id);
    const prompt = profile && profile.id !== 'default' ? [
        'Response style guide: Preserve the character and conversational context. This guide determines only the style of the response.',
        profile.prompt,
        lengths[settings.length] || lengths.medium,
        creativity[settings.creativity] || creativity.balanced,
        (narrations[settings.narration] || narrations.medium),
        settings.custom ? `User’s custom instruction for response style: ${settings.custom}` : '',
    ].filter(Boolean).join('\n') : '';
    setExtensionPrompt(KEY, quiet ? '' : prompt, extension_prompt_types.IN_CHAT, 0, false, extension_prompt_roles.SYSTEM);
    const button = document.getElementById('arp-open');
    if (button) {
        button.classList.toggle('arp-active', Boolean(profile && profile.id !== 'default'));
        button.title = profile ? `سبک پاسخ: ${profile.name}` : 'AI Response PRO';
    }
}

function optionButtons(name, choices, selected) {
    return `<div class="arp-options" role="group">${choices.map(([value, label]) => `<button type="button" data-option="${name}" data-value="${value}" class="${selected === value ? 'selected' : ''}" aria-pressed="${selected === value}">${label}</button>`).join('')}</div>`;
}

async function applyDefaultPreset() {
    const response = await fetch('/api/presets/restore', {
        method: 'POST',
        headers: getRequestHeaders(),
        body: JSON.stringify({ apiId: 'openai', name: 'Default' }),
    });
    if (!response.ok) throw new Error('Unable to load the default preset');
    const { isDefault, preset } = await response.json();
    if (!isDefault) throw new Error('Default preset not found');

    const protectedSettings = new Set(['temperature', 'presence_penalty', 'top_p', 'top_k', 'openai_max_context', 'openai_max_tokens', 'prompts', 'prompt_order', 'media_inlining', 'extensions']);
    for (const [key, [selector, setting, isCheckbox, isConnection]] of Object.entries(settingsToUpdate)) {
        if (isConnection || protectedSettings.has(key) || preset[key] === undefined) continue;
        if (selector) {
            const input = jQuery(selector);
            if (isCheckbox) input.prop('checked', preset[key]);
            else input.val(preset[key]);
            input.trigger('input', { source: 'preset' });
        }
        oai_settings[setting] = structuredClone(preset[key]);
    }
    jQuery('#openai_logit_bias_preset').trigger('change');
    await eventSource.emit(event_types.OAI_PRESET_CHANGED_AFTER);
    saveSettingsDebounced();
}

function showPanel() {
    const existing = document.getElementById('arp-overlay');
    if (existing) existing.remove();
    let selected = profiles.some(item => item.id === config().active) ? config().active : profiles[0].id;
    let draft = profileConfig(selected);
    const overlay = document.createElement('div');
    overlay.id = 'arp-overlay';
    overlay.innerHTML = `<section class="arp-dialog" role="dialog" aria-modal="true" aria-labelledby="arp-title" dir="rtl"><header><div><h2 id="arp-title">AI Response <span>PRO</span></h2><p>شخصیت و سبک پاسخ را انتخاب کن</p></div><button type="button" class="arp-close" aria-label="بستن">×</button></header><div class="arp-body"><div class="arp-profiles"></div><div class="arp-settings"></div></div><footer><button type="button" class="arp-disable">خاموش کردن</button><button type="button" class="arp-save">تأیید و انتخاب</button></footer></section>`;
    document.body.append(overlay);
    const list = overlay.querySelector('.arp-profiles');
    const editor = overlay.querySelector('.arp-settings');
    function render() {
        list.innerHTML = profiles.map(profile => `<button type="button" class="arp-profile ${profile.id === selected ? 'selected' : ''}" data-profile="${profile.id}" aria-pressed="${profile.id === selected}"><span class="arp-icon">${profile.icon}</span><span><strong>${profile.name}</strong><small>${profile.description}</small></span><span class="arp-check">✓</span></button>`).join('');
        const profile = profiles.find(item => item.id === selected);
        if (profile.id === 'default') {
            editor.innerHTML = '<h3>حالت پیش‌فرض</h3><p class="arp-hint">تنظیمات اولیه SillyTavern اعمال می‌شوند. تنظیمات اتصال، نمونه‌گیری ضروری آروان و سقف پاسخ حفظ می‌شوند و افزونه دستور اضافی نمی‌فرستد.</p>';
            return;
        }
        editor.innerHTML = `<h3>تنظیمات ${profile.name}</h3><label>طول پاسخ</label>${optionButtons('length', [['short', 'کوتاه'], ['medium', 'متوسط'], ['long', 'بلند']], draft.length)}<label>خلاقیت</label>${optionButtons('creativity', [['rational', 'سنجیده'], ['balanced', 'متعادل'], ['creative', 'خلاق']], draft.creativity)}<label>سرعت روایت</label>${optionButtons('narration', [['medium', 'متوسط'], ['quick', 'سریع'], ['detailed', 'مفصل']], draft.narration)}<label for="arp-custom">دستور سفارشی</label><textarea id="arp-custom" maxlength="2000" placeholder="مثلاً صمیمی حرف بزن و از مثال استفاده کن"></textarea><p class="arp-hint">طول، خلاقیت و سرعت روایت با دستور به مدل هدایت می‌شوند و نتیجه به مدل بستگی دارد.</p>`;
        editor.querySelector('textarea').value = draft.custom;
    }
    render();
    overlay.addEventListener('click', async event => {
        if (event.target === overlay || event.target.closest('.arp-close')) { overlay.remove(); return; }
        const profileButton = event.target.closest('[data-profile]');
        if (profileButton) { selected = profileButton.dataset.profile; draft = profileConfig(selected); render(); return; }
        const option = event.target.closest('[data-option]');
        if (option) { draft[option.dataset.option] = option.dataset.value; render(); return; }
        if (event.target.closest('.arp-disable')) { config().active = ''; updatePrompt(); saveSettingsDebounced(); overlay.remove(); return; }
        if (event.target.closest('.arp-save')) {
            const saveButton = overlay.querySelector('.arp-save');
            saveButton.disabled = true;
            try {
                if (selected === 'default') await applyDefaultPreset();
                config().profiles[selected] = { ...draft };
                config().active = selected;
                updatePrompt();
                saveSettingsDebounced();
                overlay.remove();
            } catch (error) {
                console.error('AI Response PRO:', error);
                toastr.error('بارگذاری تنظیمات اولیه SillyTavern ناموفق بود.');
                saveButton.disabled = false;
            }
        }
    });
    overlay.addEventListener('input', event => { if (event.target.id === 'arp-custom') draft.custom = event.target.value; });
    overlay.addEventListener('keydown', event => { if (event.key === 'Escape') overlay.remove(); });
    overlay.querySelector('.arp-close').focus();
}

jQuery(() => {
    const sendButton = document.getElementById('send_but');
    if (!sendButton) return;
    const button = document.createElement('button');
    button.id = 'arp-open';
    button.type = 'button';
    button.setAttribute('aria-label', 'انتخاب سبک پاسخ');
    button.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i>';
    button.addEventListener('click', showPanel);
    sendButton.before(button);
    eventSource.on(event_types.CHAT_CHANGED, () => updatePrompt());
    eventSource.on(event_types.GENERATION_STARTED, type => updatePrompt(type === 'quiet'));
    updatePrompt();
});
