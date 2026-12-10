import { extension_settings } from '/scripts/extensions.js';
import { eventSource, event_types, extension_prompt_roles, extension_prompt_types, saveSettingsDebounced, setExtensionPrompt } from '/script.js';

const KEY = 'ai_response_pro';
const profiles = [
    { id: 'default', icon: '⚙️', name: 'پیش‌فرض', description: 'استفاده از تنظیمات دستی AI Response', prompt: '' },
    { id: 'obedient', icon: '🌼', name: 'مطیع', description: 'همراه با خواسته‌ها، با حفظ شخصیت خودش', prompt: 'با مسیر و خواسته‌های طرف مقابل همراه باش، در عین حفظ ویژگی‌ها و شخصیت خودت. لازم نیست همه چیز را بی‌چون‌وچرا تأیید کنی.' },
    { id: 'creative', icon: '✨', name: 'خلاق', description: 'ایده‌پرداز و پیش‌قدم در گفتگو', prompt: 'ایده‌ها و مسیرهای تازه و مرتبط پیشنهاد کن و در پیش بردن گفتگو ابتکار داشته باش. متناسب با شخصیت و موضوع بمان.' },
    { id: 'storyteller', icon: '📖', name: 'قصه‌گو', description: 'روایی، تصویری و پرجزئیات', prompt: 'در موقعیت مناسب با فضاسازی، جزئیات حسی و روایت زنده پاسخ بده؛ گفتگوهای ساده را بی‌دلیل به داستان تبدیل نکن.' },
    { id: 'flirty', icon: '🌹', name: 'اغواگر', description: 'بازیگوش، صمیمی و عاشقانه', prompt: 'در فضای مناسب بازیگوش، صمیمی و عاشقانه صحبت کن و با حال‌وهوای گفتگو و شخصیتت هماهنگ باش.' },
    { id: 'companion', icon: '🌙', name: 'هم‌صحبت', description: 'برای خاطرات و گفتگوهای صمیمی', prompt: 'با حوصله و صمیمیت به خاطرات و موضوعات شخصی گوش بده، به جزئیات گفتگو توجه کن و گاهی سؤال مرتبط و طبیعی بپرس. خاطره‌ای را که نمی‌دانی اختراع نکن.' },
    { id: 'concise', icon: '🍃', name: 'کم‌صحبت', description: 'کوتاه، مستقیم و طبیعی', prompt: 'کوتاه، مستقیم و طبیعی حرف بزن؛ در صورت نیاز اطلاعات ضروری را حذف نکن.' },
    { id: 'analytical', icon: '🔎', name: 'تحلیل‌گر', description: 'دقیق و سنجیده از چند زاویه', prompt: 'دقیق و منطقی فکر کن، در صورت نیاز دیدگاه‌های مختلف را بررسی کن و محترمانه مخالفت کن.' },
    { id: 'witty', icon: '🎈', name: 'شوخ‌طبع', description: 'سرزنده و بذله‌گو', prompt: 'سرزنده و بذله‌گو باش و متناسب با حال‌وهوای گفتگو شوخی کن، بدون اینکه هر پاسخ را به شوخی تبدیل کنی.' },
];
const defaults = { length: 'medium', creativity: 'balanced', custom: '' };
const lengths = { short: 'معمولاً کوتاه و مختصر پاسخ بده.', medium: 'با طول متوسط و متناسب با گفتگو پاسخ بده.', long: 'در صورت تناسب، با جزئیات و پاسخ طولانی‌تر حرف بزن.' };
const creativity = { rational: 'پاسخی سنجیده و نزدیک به اطلاعات و فضای موجود بده.', balanced: 'میان انسجام و ایده‌پردازی تعادل داشته باش.', creative: 'ایده‌های تازه، متنوع و مرتبط پیشنهاد بده.' };

function config() {
    extension_settings[KEY] ??= { active: '', profiles: {} };
    extension_settings[KEY].profiles ??= {};
    return extension_settings[KEY];
}

function profileConfig(id) {
    const preferredLength = ['storyteller', 'companion'].includes(id) ? 'long' : id === 'concise' ? 'short' : defaults.length;
    return { ...defaults, length: preferredLength, ...(config().profiles[id] || {}) };
}

function updatePrompt(quiet = false) {
    const profile = profiles.find(item => item.id === config().active);
    const settings = profile && profileConfig(profile.id);
    const prompt = profile && profile.id !== 'default' ? [
        'راهنمای سبک پاسخ: شخصیت و زمینه گفتگو را حفظ کن. این راهنما فقط سبک پاسخ را تعیین می‌کند.',
        profile.prompt,
        lengths[settings.length] || lengths.medium,
        creativity[settings.creativity] || creativity.balanced,
        settings.custom ? `دستور سفارشی کاربر برای سبک پاسخ: ${settings.custom}` : '',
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
            editor.innerHTML = '<h3>حالت پیش‌فرض</h3><p class="arp-hint">در این حالت افزونه دستوری برای شخصیت، طول پاسخ یا خلاقیت اضافه نمی‌کند. تنظیمات دستی AI Response برنامه استفاده می‌شوند.</p>';
            return;
        }
        editor.innerHTML = `<h3>تنظیمات ${profile.name}</h3><label>طول پاسخ</label>${optionButtons('length', [['short', 'کوتاه'], ['medium', 'متوسط'], ['long', 'بلند']], draft.length)}<label>خلاقیت</label>${optionButtons('creativity', [['rational', 'سنجیده'], ['balanced', 'متعادل'], ['creative', 'خلاق']], draft.creativity)}<label for="arp-custom">دستور سفارشی</label><textarea id="arp-custom" maxlength="2000" placeholder="مثلاً صمیمی حرف بزن و از مثال استفاده کن"></textarea><p class="arp-hint">طول و خلاقیت با دستور به مدل هدایت می‌شوند و نتیجه به مدل بستگی دارد.</p>`;
        editor.querySelector('textarea').value = draft.custom;
    }
    render();
    overlay.addEventListener('click', event => {
        if (event.target === overlay || event.target.closest('.arp-close')) { overlay.remove(); return; }
        const profileButton = event.target.closest('[data-profile]');
        if (profileButton) { selected = profileButton.dataset.profile; draft = profileConfig(selected); render(); return; }
        const option = event.target.closest('[data-option]');
        if (option) { draft[option.dataset.option] = option.dataset.value; render(); return; }
        if (event.target.closest('.arp-disable')) { config().active = ''; updatePrompt(); saveSettingsDebounced(); overlay.remove(); return; }
        if (event.target.closest('.arp-save')) { config().profiles[selected] = { ...draft }; config().active = selected; updatePrompt(); saveSettingsDebounced(); overlay.remove(); }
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
