// Soraya Theme — RTL sidebar navigation + Explore home + Emochi-style chat UI for SillyTavern.
import * as personas from '/scripts/personas.js';
import { writeExtensionField, UNSET_VALUE, extension_settings, findExtension } from '/scripts/extensions.js';
import { saveSettingsDebounced } from '/script.js';

const ctx = () => SillyTavern.getContext();

// Sidebar entries that open an existing SillyTavern drawer.
const DRAWERS = {
    characters: '#rightNavHolder',
    personas: '#persona-management-button',
    worlds: '#WI-SP-button',
    api: '#sys-settings-button',
    ai: '#ai-config-button',
    formatting: '#advanced-formatting-button',
    ui: '#user-settings-button',
    backgrounds: '#backgrounds-button',
    extensions: '#extensions-settings-button',
};

const state = {
    view: 'explore', // 'explore' | 'chat' | 'recent' | 'profile' | 'settings'
    prevView: 'recent', // where the chat header's back button returns to
    filter: 'all', // 'all' | 'recent' | 'fav' | tag id
    search: '',
    exploreSort: 'recent', // 'recent' | 'name'
    chatsTab: 'chats', // 'chats' | 'chars'
    chatSearch: '',
    profileTab: 'creations', // 'creations' | 'collect' | 'gallery'
    replying: false,
    replyLive: false,
    replyToken: 0,
};

const REPLY_TYPES = new Set(['normal', 'regenerate', 'swipe', 'continue']);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));

// Layout direction and chrome language follow SillyTavern's UI language
// (localStorage 'language', including explicit "en"). RTL for Persian/Arabic/Hebrew/etc.
// Persian copy only for fa*; every other UI language, including English, uses the English chrome.
const RTL_LANGS = /^(fa|ar|he|ur|iw|sd|ps|ckb|dv|ug)/i;
let DIR = 'ltr';
let LANG = 'en';

const COPY = {
    fa: {
        brand: 'ثریا',
        explore: 'کاوش',
        currentChat: 'گفتگوی فعلی',
        recentChats: 'گفتگوهای اخیر',
        characters: 'مدیریت کاراکترها',
        personas: 'مدیریت پرسونا',
        worlds: 'دنیاها',
        chats: 'گفتگوها',
        settings: 'تنظیمات',
        backgrounds: 'پس‌زمینه‌ها',
        api: 'اتصال API',
        ai: 'تنظیمات پاسخ AI',
        formatting: 'قالب‌بندی',
        ui: 'ظاهر و کاربری',
        extensions: 'افزونه‌ها',
        profileTitle: 'پروفایل',
        myProfile: 'پروفایل من',
        heroTitle: 'دنیای کاراکترهای تو',
        heroText: 'با کاراکترهایی که خودت ساختی گفتگو کن؛ همیشه در دسترس.',
        heroStart: 'شروع گفتگو',
        searchPh: 'جستجوی کاراکتر...',
        togglePanel: 'نمایش/پنهان کردن پنل کاراکتر',
        addFav: 'افزودن به محبوب‌ها',
        favorited: 'محبوب',
        editChar: 'ویرایش کاراکتر',
        statMsgs: 'پیام در این گفتگو',
        statChats: 'گفتگو',
        statLast: 'آخرین گفتگو',
        newChat: 'گفتگوی جدید',
        history: 'تاریخچه',
        replying: 'در حال جواب دادن',
        replyingName: '{name} در حال جواب دادن',
        regen: 'بازتولید',
        continue: 'ادامه',
        yesterday: 'دیروز',
        daysAgo: '{n} روز پیش',
        monthsAgo: '{n} ماه پیش',
        all: 'همه',
        recent: 'اخیر',
        favorites: 'محبوب‌ها',
        newCharacter: 'ساخت کاراکتر جدید',
        noCharacters: 'کاراکتری پیدا نشد.',
        chatWith: 'گفتگو با {name}',
        userFallback: 'کاربر',
        noChats: 'هنوز گفتگویی نداری.',
        copyParagraph: 'کپی این بند',
        memoryTitle: 'این پیام را با یک تگ به خاطره تبدیل کن',
        memory: 'خاطره',
        memoryPrompt: 'تگ این خاطره؟ مثلاً حمام',
        memoryNoText: 'این پیام متنی برای ذخیره ندارد.',
        memoryShort: 'متن پیام بلند بود و برای صرفه‌جویی توکن کوتاه ذخیره شد.',
        noRecent: 'گفتگوی اخیری وجود ندارد.',
        pickCharacter: 'اول از صفحه‌ی کاوش یک کاراکتر انتخاب کن.',
        copied: 'کپی شد',
        copyFail: 'کپی نشد',
        appearanceTitle: 'ظاهر ثابت (تولید عکس)',
        appearancePh: 'ویژگی‌های ظاهری ثابت کاراکتر که در همه‌ی عکس‌های او تکرار می‌شود. مثال: زن جوان، موهای مشکی بلند و موج‌دار، چشم‌های سبز، پیراهن صورتی',
        negativeTitle: 'صفات ناخواسته (Negative)',
        negativePh: 'چیزهایی که نباید در عکس کاراکتر دیده شود. مثال: چشم آبی, موی کوتاه',
        pfPersonality: 'شخصیت',
        pfPersonalityPh: 'خلق، رفتار و لحن',
        pfPast: 'گذشته',
        pfPastPh: 'کودکی، خانواده و اتفاق‌های مهم',
        pfAge: 'سن',
        pfAgePh: 'مثلاً ۱۷',
        pfInterests: 'علاقه‌ها',
        pfInterestsPh: 'چیزهایی که دوست دارد',
        memoryNeedBoth: 'تگ و متن حافظه هر دو لازم است.',
        memoryBookMissing: 'کتاب حافظهٔ نورا پیدا نشد.',
        memoryUpdated: 'حافظهٔ «{name}» به‌روز شد.',
        memoryCreateFail: 'حافظه ساخته نشد.',
        memorySaved: 'تگ «{name}» ذخیره شد. با گفتن همین کلمه، نورا به یاد می‌آورد.',
        memoryNoTags: 'هنوز تگی نیست.',
        memoryTagsTitle: 'تگ‌های حافظه',
        listSep: '، ',
        tagArg: 'نام تگ',
        rememberHelp: 'یک حافظه را با تگ ذخیره می‌کند. مثال: /یاد tag=کلینیک نورا ترخیص شده است',
        memoriesHelp: 'تگ‌های حافظهٔ نورا را نشان می‌دهد.',
        chatsTab: 'گفتگوها',
        charsTab: 'کاراکترها',
        searchChatsPh: 'جستجو در گفتگوها...',
        back: 'بازگشت',
        openCharPanel: 'پنل کاراکتر',
        personaSheetTitle: 'انتخاب پرسونا',
        personaManage: 'مدیریت پرسونا',
        noPersonas: 'پرسونایی پیدا نشد.',
        arpDefault: 'AI Response PRO',
        quickReplyShow: 'نمایش پاسخ‌های سریع',
        quickReplyHide: 'پنهان‌کردن پاسخ‌های سریع',
        insertAsterisks: 'گذاشتن متن بین دو ستاره',
        store: 'صندوقچه ثریا',
        storeOff: 'صندوقچه ثریا غیرفعال است.',
        suggestedTitle: 'پیشنهادی ثریا',
        suggestedSub: 'کاراکترهای برگزیدهٔ صندوقچه',
        recentCharactersTitle: 'کاراکترهای من',
        characterDownloading: 'در حال دریافت {name}…',
        worldsTitle: 'دنیاها و لوربوک‌ها',
        storeBadge: 'استور',
        addedBadge: 'افزوده شده',
        worldBadge: 'لوربوک',
        worldEntries: '{n} مدخل',
        worldCoverSet: 'انتخاب عکس دنیا',
        worldCoverRemove: 'حذف عکس دنیا',
        worldCoverSaved: 'عکس دنیا ذخیره شد.',
        worldCoverFail: 'عکس دنیا ذخیره نشد.',
        storeLoading: 'در حال دریافت پیشنهادها…',
        storeEmpty: 'پیشنهادی برای نمایش نیست.',
        worldEmpty: 'هنوز دنیایی نداری.',
        storeRefresh: 'بازخوانی پیشنهادها',
        storeManage: 'مدیریت صندوقچه',
        sortToggle: 'تغییر مرتب‌سازی',
        sortRecent: 'مرتب‌سازی: آخرین گفتگو',
        sortName: 'مرتب‌سازی: نام',
        justNow: 'الان',
        minutesAgo: '{n} دقیقه پیش',
        hoursAgo: '{n} ساعت پیش',
        tabCreations: 'ایجادها',
        tabCollect: 'مجموعه',
        tabGallery: 'گالری',
        statCreations: 'کاراکتر',
        statFavorites: 'محبوب',
        statInteractions: 'تعامل',
        noCollect: 'هنوز کاراکتری را محبوب نکرده‌ای.',
        noGallery: 'هنوز کاراکتری با تصویر نداری.',
        settingsPageTitle: 'تنظیمات',
        grpPersonalization: 'شخصی‌سازی',
        grpChat: 'گفتگو و AI',
        grpContent: 'محتوا',
        grpAccount: 'حساب',
        rowLanguage: 'زبان',
        rowLogout: 'خروج از حساب',
        rowAbout: 'دربارهٔ ثریا',
        firstMsgEdit: 'ویرایش',
        firstMsgEditTitle: 'ویرایش پیام اول',
        scenario: 'ساخت سناریو',
        scenarioTitle: 'ساخت سناریو با هوش مصنوعی',
        scenarioPromptText: 'پیشنهادت برای سناریو چیست؟',
        scenarioPlaceholder: 'مثلاً: در یک کافهٔ بارانی همدیگر را می‌بینیم...',
        scenarioOk: 'بساز',
        cancel: 'انصراف',
        scenarioNeedSuggestion: 'اول یک پیشنهاد برای سناریو بنویس.',
        scenarioGenerating: 'در حال ساخت سناریو…',
        scenarioFailed: 'ساخت سناریو ناموفق بود.',
        scenarioDone: 'سناریو ساخته شد. با کشیدن پیام می‌توانی بین نسخه‌ها جابه‌جا شوی.',
        scenarioNoChar: 'کاراکتری فعال نیست.',
        bilingualChat: 'چت دوزبانه',
        bilingualChatTitle: 'چت به انگلیسی، نمایش به زبان من',
        bilingualLang: 'زبان نمایش',
        bilingualLangTitle: 'زبان نمایش پیام‌ها',
        bilingualLangHint: 'پیام‌های کاراکتر و پیام‌های تو به این زبان نشان داده می‌شوند.',
        bilingualOnToast: 'چت دوزبانه فعال شد — مدل انگلیسی می‌بیند و نمایش به {lang} است.',
        bilingualOffToast: 'چت دوزبانه خاموش شد.',
        bilingualLangSet: 'زبان نمایش: {name}',
        bilingualTranslateChat: 'ترجمه‌ی گفتگوی فعلی',
        bilingualNoTranslateExt: 'افزونه‌ی مترجم فعال نیست. از تنظیمات افزونه‌ها آن را روشن کن.',
        bilingualNoLangs: 'زبانی برای نمایش پیدا نشد.',
        bilingualStateOn: 'روشن',
        bilingualStateOff: 'خاموش',
        bilingualTranslateStarted: 'ترجمه‌ی گفتگوی فعلی شروع شد…',
    },
    en: {
        brand: 'Soraya',
        explore: 'Explore',
        currentChat: 'Current chat',
        recentChats: 'Recent chats',
        characters: 'Characters',
        personas: 'Personas',
        worlds: 'Worlds',
        chats: 'Chats',
        settings: 'Settings',
        backgrounds: 'Backgrounds',
        api: 'API connection',
        ai: 'AI response',
        formatting: 'Formatting',
        ui: 'Interface',
        extensions: 'Extensions',
        profileTitle: 'Profile',
        myProfile: 'My profile',
        heroTitle: 'Your characters',
        heroText: 'Chat with the characters you made. They stay right here.',
        heroStart: 'Start chatting',
        searchPh: 'Search characters...',
        togglePanel: 'Show or hide the character panel',
        addFav: 'Favorite',
        favorited: 'Favorited',
        editChar: 'Edit character',
        statMsgs: 'Messages',
        statChats: 'Chats',
        statLast: 'Last chat',
        newChat: 'New chat',
        history: 'History',
        replying: 'Replying',
        replyingName: '{name} is replying',
        regen: 'Regenerate',
        continue: 'Continue',
        yesterday: 'Yesterday',
        daysAgo: '{n} days ago',
        monthsAgo: '{n} months ago',
        all: 'All',
        recent: 'Recent',
        favorites: 'Favorites',
        newCharacter: 'New character',
        noCharacters: 'No characters found.',
        chatWith: 'Chat with {name}',
        userFallback: 'You',
        noChats: 'No chats yet.',
        copyParagraph: 'Copy this paragraph',
        memoryTitle: 'Save this message as a tagged memory',
        memory: 'Memory',
        memoryPrompt: 'Tag for this memory? For example: clinic',
        memoryNoText: 'This message has no text to save.',
        memoryShort: 'The message was long, so it was shortened to save tokens.',
        noRecent: 'No recent chats.',
        pickCharacter: 'Pick a character from Explore first.',
        copied: 'Copied',
        copyFail: 'Could not copy',
        appearanceTitle: 'Consistent look (image generation)',
        appearancePh: 'Looks that stay the same in every picture of this character. Example: young woman, long wavy black hair, green eyes, pink dress',
        negativeTitle: 'Unwanted traits (negative)',
        negativePh: 'Things that should not appear. Example: blue eyes, short hair',
        pfPersonality: 'Personality',
        pfPersonalityPh: 'Temper, habits, and voice',
        pfPast: 'Past',
        pfPastPh: 'Childhood, family, and important events',
        pfAge: 'Age',
        pfAgePh: 'For example, 17',
        pfInterests: 'Interests',
        pfInterestsPh: 'Things they like',
        memoryNeedBoth: 'Both a tag and memory text are required.',
        memoryBookMissing: 'Nora’s memory book was not found.',
        memoryUpdated: 'Memory “{name}” updated.',
        memoryCreateFail: 'Could not create the memory.',
        memorySaved: 'Tag “{name}” saved. Saying that word brings it back.',
        memoryNoTags: 'No tags yet.',
        memoryTagsTitle: 'Memory tags',
        listSep: ', ',
        tagArg: 'Tag name',
        rememberHelp: 'Saves a memory under a tag. Example: /remember tag=clinic Nora was discharged',
        memoriesHelp: 'Lists Nora’s memory tags.',
        chatsTab: 'Chats',
        charsTab: 'Characters',
        searchChatsPh: 'Search chats...',
        back: 'Back',
        openCharPanel: 'Character panel',
        personaSheetTitle: 'Choose a persona',
        personaManage: 'Manage personas',
        noPersonas: 'No personas found.',
        arpDefault: 'AI Response PRO',
        quickReplyShow: 'Show quick replies',
        quickReplyHide: 'Hide quick replies',
        insertAsterisks: 'Put text between asterisks',
        store: 'Soraya Store',
        storeOff: 'Soraya Store is turned off.',
        suggestedTitle: "Soraya's picks",
        suggestedSub: 'Curated by the store',
        recentCharactersTitle: 'My characters',
        characterDownloading: 'Downloading {name}…',
        worldsTitle: 'Worlds & lorebooks',
        storeBadge: 'Store',
        addedBadge: 'Added',
        worldBadge: 'Lorebook',
        worldEntries: '{n} entries',
        worldCoverSet: 'Choose world image',
        worldCoverRemove: 'Remove world image',
        worldCoverSaved: 'World image saved.',
        worldCoverFail: 'Could not save the world image.',
        storeLoading: 'Loading suggestions…',
        storeEmpty: 'No suggestions to show.',
        worldEmpty: 'No worlds yet.',
        storeRefresh: 'Refresh suggestions',
        storeManage: 'Manage store',
        sortToggle: 'Change sorting',
        sortRecent: 'Sort: last chat',
        sortName: 'Sort: name',
        justNow: 'Now',
        minutesAgo: '{n} min ago',
        hoursAgo: '{n} h ago',
        tabCreations: 'Creations',
        tabCollect: 'Collect',
        tabGallery: 'Gallery',
        statCreations: 'Characters',
        statFavorites: 'Favorites',
        statInteractions: 'Interactions',
        noCollect: 'You have not favorited any characters yet.',
        noGallery: 'No characters with a picture yet.',
        settingsPageTitle: 'Settings',
        grpPersonalization: 'Personalization',
        grpChat: 'Chat & AI',
        grpContent: 'Content',
        grpAccount: 'Account',
        rowLanguage: 'Language',
        rowLogout: 'Logout',
        rowAbout: 'About Soraya',
        firstMsgEdit: 'Edit',
        firstMsgEditTitle: 'Edit first message',
        scenario: 'Create scenario',
        scenarioTitle: 'Create a scenario with AI',
        scenarioPromptText: 'What is your suggestion for the scenario?',
        scenarioPlaceholder: 'For example: we meet in a rainy café...',
        scenarioOk: 'Create',
        cancel: 'Cancel',
        scenarioNeedSuggestion: 'Write a suggestion for the scenario first.',
        scenarioGenerating: 'Creating the scenario…',
        scenarioFailed: 'Could not create the scenario.',
        scenarioDone: 'Scenario created. Swipe the message to switch between versions.',
        scenarioNoChar: 'No active character.',
        bilingualChat: 'Bilingual chat',
        bilingualChatTitle: 'Chat in English, display in my language',
        bilingualLang: 'Display language',
        bilingualLangTitle: 'Message display language',
        bilingualLangHint: 'Character messages and your messages are shown in this language.',
        bilingualOnToast: 'Bilingual chat on — the model sees English and the display is {lang}.',
        bilingualOffToast: 'Bilingual chat off.',
        bilingualLangSet: 'Display language: {name}',
        bilingualTranslateChat: 'Translate current chat',
        bilingualNoTranslateExt: 'The translator extension is not enabled. Turn it on in Extensions.',
        bilingualNoLangs: 'No languages to show.',
        bilingualStateOn: 'On',
        bilingualStateOff: 'Off',
        bilingualTranslateStarted: 'Translating the current chat…',
    },
};

function tr(key, vars) {
    const table = COPY[LANG] || COPY.en;
    let text = table[key] ?? COPY.en[key] ?? key;
    if (vars) {
        for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, String(value ?? ''));
    }
    return text;
}

function detectDir() {
    let lang = 'en';
    try { lang = String(localStorage.getItem('language') || navigator.language || 'en').toLowerCase(); } catch { /* ignore */ }
    DIR = RTL_LANGS.test(lang) ? 'rtl' : 'ltr';
    LANG = lang.startsWith('fa') ? 'fa' : 'en';
    document.body.setAttribute('data-ton-dir', DIR);
    document.body.setAttribute('data-ton-lang', LANG);
    return DIR;
}

function sidebarHtml() {
    const item = (key, icon, label, extra = '') =>
        `<button class="ton-nav" data-nav="${key}" ${extra}><i class="fa-solid ${icon} fa-fw"></i><span>${label}</span></button>`;
    return `
    <aside id="ton-side" dir="${DIR}" lang="${LANG}">
        <div class="ton-brand"><span class="ton-logo"><img src="/scripts/extensions/third-party/soraya-theme/logo.png" alt=""></span><span>${tr('brand')}</span></div>
        <nav class="ton-nav-main">
            ${item('explore', 'fa-compass', tr('explore'))}
            ${item('chat', 'fa-comments', tr('currentChat'))}
            ${item('recent', 'fa-clock-rotate-left', tr('recentChats'))}
            <div class="ton-sep"></div>
            ${item('characters', 'fa-address-card', tr('characters'))}
            ${item('personas', 'fa-face-smile', tr('personas'))}
            ${item('worlds', 'fa-book-atlas', tr('worlds'))}
        </nav>
        <button class="ton-fab" data-action="create" aria-label="${tr('newCharacter')}" title="${tr('newCharacter')}"><i class="fa-solid fa-plus"></i></button>
        <div class="ton-chats-head">${tr('chats')}</div>
        <div class="ton-chats"></div>
        <div class="ton-side-bottom">
            ${item('settings', 'fa-gear', tr('settings'))}
            <button class="ton-profile" data-nav="profile" title="${tr('profileTitle')}">
                <img class="ton-profile-img" alt="">
                <div class="ton-profile-text"><b class="ton-profile-name"></b><small>${tr('myProfile')}</small></div>
            </button>
        </div>
    </aside>`;
}

function exploreHtml() {
    return `
    <main id="ton-explore" dir="${DIR}" lang="${LANG}">
        <section class="ton-hero">
            <div class="ton-hero-text">
                <h1>${tr('heroTitle')}</h1>
                <p>${tr('heroText')}</p>
                <button class="ton-hero-btn" data-action="hero-chat"><i class="fa-solid fa-play"></i> <span>${tr('heroStart')}</span></button>
            </div>
            <div class="ton-hero-pic"></div>
        </section>
        <section class="ton-toolbar">
            <div class="ton-tabsrow">
                <div class="ton-chips"></div>
                <button class="ton-sort" data-action="sort" title="${tr('sortRecent')}"><i class="fa-solid fa-arrow-down-wide-short"></i></button>
            </div>
            <label class="ton-search"><i class="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="${tr('searchPh')}"></label>
        </section>
        <section class="ton-shelf" data-shelf="suggested">
            <header class="ton-shelf-head">
                <div class="ton-shelf-title"><h2>${tr('suggestedTitle')}</h2><span class="ton-shelf-sub">${tr('suggestedSub')}</span></div>
                <div class="ton-shelf-tools">
                    <button type="button" class="ton-shelf-btn" data-action="store-refresh" title="${tr('storeRefresh')}" aria-label="${tr('storeRefresh')}"><i class="fa-solid fa-rotate"></i></button>
                    <button type="button" class="ton-shelf-btn" data-action="store-manage" title="${tr('storeManage')}" aria-label="${tr('storeManage')}"><i class="fa-solid fa-gear"></i></button>
                </div>
            </header>
            <div class="ton-grid ton-shelf-grid" data-grid="suggested"></div>
            <div class="ton-shelf-state" hidden>${tr('storeLoading')}</div>
        </section>
        <section class="ton-shelf" data-shelf="recent">
            <header class="ton-shelf-head">
                <div class="ton-shelf-title"><h2>${tr('recentCharactersTitle')}</h2></div>
            </header>
            <div class="ton-grid ton-shelf-grid" data-grid="recent"></div>
        </section>
        <section class="ton-shelf" data-shelf="worlds">
            <header class="ton-shelf-head">
                <div class="ton-shelf-title"><h2>${tr('worldsTitle')}</h2></div>
                <div class="ton-shelf-tools">
                    <button type="button" class="ton-shelf-btn" data-action="worlds-manage" title="${tr('worlds')}" aria-label="${tr('worlds')}"><i class="fa-solid fa-book-atlas"></i></button>
                </div>
            </header>
            <div class="ton-grid ton-shelf-grid ton-world-grid" data-grid="worlds"></div>
        </section>
        <section id="soraya-recent" dir="${DIR}" lang="${LANG}">
            <h2 class="soraya-recent-title">${tr('recentChats')}</h2>
            <header class="ton-mhead">
                <div class="ton-mtabs">
                    <button class="ton-mtab active" data-mtab="chats">${tr('chatsTab')}</button>
                    <button class="ton-mtab" data-mtab="chars">${tr('charsTab')}</button>
                </div>
                <button class="ton-micon" data-action="chat-search" aria-label="${tr('searchChatsPh')}"><i class="fa-solid fa-magnifying-glass"></i></button>
            </header>
            <label class="ton-msearch" hidden><i class="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="${tr('searchChatsPh')}"></label>
            <div class="soraya-recent-list"></div>
        </section>
    </main>`;
}

function profileHtml() {
    return `
    <main id="ton-profile" dir="${DIR}" lang="${LANG}">
        <button class="ton-pgear" data-action="settings" aria-label="${tr('settings')}" title="${tr('settings')}"><i class="fa-solid fa-gear"></i></button>
        <header class="ton-profile-hero">
            <div class="ton-avatar-wrap"><img class="ton-avatar" alt=""></div>
            <div class="ton-profile-head">
                <h1 class="ton-profile-title"></h1>
                <div class="ton-profile-stats">
                    <div><b data-pstat="creations">0</b><small>${tr('statCreations')}</small></div>
                    <div><b data-pstat="favorites">0</b><small>${tr('statFavorites')}</small></div>
                    <div><b data-pstat="interactions">0</b><small>${tr('statInteractions')}</small></div>
                </div>
            </div>
        </header>
        <nav class="ton-phub">
            <button class="ton-phub-btn" data-action="hub-chat"><i class="fa-solid fa-comments"></i><span>${tr('currentChat')}</span></button>
            <button class="ton-phub-btn" data-action="store"><i class="fa-solid fa-box-open"></i><span>${tr('store')}</span></button>
            <button class="ton-phub-btn" data-action="drawer" data-key="personas"><i class="fa-solid fa-face-smile"></i><span>${tr('personas')}</span></button>
            <button class="ton-phub-btn" data-action="drawer" data-key="worlds"><i class="fa-solid fa-book-atlas"></i><span>${tr('worlds')}</span></button>
        </nav>
        <nav class="ton-ptabs">
            <button class="ton-ptab" data-ptab="creations">${tr('tabCreations')}</button>
            <button class="ton-ptab" data-ptab="collect">${tr('tabCollect')}</button>
            <button class="ton-ptab" data-ptab="gallery">${tr('tabGallery')}</button>
        </nav>
        <section class="ton-grid ton-profile-grid"></section>
    </main>`;
}

function settingsHtml() {
    return `
    <main id="ton-settings" dir="${DIR}" lang="${LANG}">
        <h1 class="ton-settings-title">${tr('settingsPageTitle')}</h1>
        <div class="ton-settings-inner"></div>
    </main>`;
}

function charPanelHtml() {
    return `
    <div id="ton-cp-backdrop"></div>
    <div id="ton-chatbg"></div>
    <button id="ton-cp-toggle" title="${tr('togglePanel')}"><i class="fa-solid fa-table-columns"></i></button>
    <aside id="ton-charpanel" dir="${DIR}" lang="${LANG}">
        <div class="ton-cp-pic">
            <button class="ton-cp-fav" data-action="fav"><i class="fa-regular fa-heart"></i> <span>${tr('addFav')}</span></button>
        </div>
        <div class="ton-cp-info">
            <button class="ton-cp-name" data-action="edit-char" title="${tr('editChar')}"><span></span><i class="fa-solid fa-chevron-right"></i></button>
            <div class="ton-cp-tags"></div>
            <p class="ton-cp-desc"></p>
            <div class="ton-cp-stats">
                <div><b data-stat="msgs">0</b><small>${tr('statMsgs')}</small></div>
                <div><b data-stat="chats">–</b><small>${tr('statChats')}</small></div>
                <div><b data-stat="last">–</b><small>${tr('statLast')}</small></div>
            </div>
            <div class="ton-cp-actions">
                <button data-action="new-chat"><i class="fa-solid fa-plus"></i> ${tr('newChat')}</button>
                <button data-action="history"><i class="fa-solid fa-clock-rotate-left"></i> ${tr('history')}</button>
            </div>
        </div>
    </aside>`;
}

function actionsHtml() {
    return `
    <div id="ton-actions" dir="${DIR}">
        <div id="ton-typing" aria-live="polite">
            <span id="ton-typing-label">${tr('replying')}</span>
            <span class="ton-typing-dots" aria-hidden="true"><i></i><i></i><i></i></span>
        </div>
        <div class="ton-pills">
            <button type="button" data-action="regen"><i class="fa-solid fa-rotate-right"></i> <span class="ton-pill-label">${tr('regen')}</span></button>
            <button type="button" data-action="continue"><i class="fa-solid fa-forward"></i> <span class="ton-pill-label">${tr('continue')}</span></button>
        </div>
        <div class="ton-mestools"></div>
    </div>`;
}

// Phone-only chat header: back, character, persona, character panel.
function chatHeadHtml() {
    return `
    <header id="ton-mchat-head" dir="${DIR}" lang="${LANG}">
        <button type="button" class="ton-mback" data-action="back" aria-label="${tr('back')}"><i class="fa-solid fa-chevron-left"></i></button>
        <img class="ton-mavatar" alt="">
        <div class="ton-mtitles">
            <b class="ton-mname"></b>
            <small class="ton-msub"><i class="fa-solid fa-user"></i><span></span></small>
        </div>
        <button type="button" class="ton-micon" data-action="char-panel" aria-label="${tr('openCharPanel')}" title="${tr('openCharPanel')}"><i class="fa-regular fa-image"></i></button>
    </header>`;
}

// Phone-only tools inside the message box: persona switcher + AI Response PRO.
function inputToolsHtml() {
    return `
    <div id="ton-inputtools" dir="${DIR}" lang="${LANG}">
        <button type="button" class="ton-itool" data-action="persona-sheet">
            <img class="ton-itool-avatar" alt=""><span class="ton-itool-label" dir="auto"></span>
        </button>
        <button type="button" class="ton-itool" data-action="arp">
            <i class="fa-solid fa-wand-magic-sparkles"></i><span class="ton-itool-label" dir="auto"></span>
        </button>
        <button type="button" class="ton-itool ton-qr-toggle" data-action="quick-reply" aria-controls="qr--bar qr--popout"><i class="fa-solid fa-bolt"></i></button>
    </div>`;
}

function initAsteriskButton() {
    const textarea = document.getElementById('send_textarea');
    const label = tr('insertAsterisks');
    const button = $('<button type="button" id="ton-insert-asterisks">**</button>')
        .attr({ 'aria-label': label, title: label })
        .insertAfter('#leftSendForm #options_button');

    button.on('pointerdown', event => event.preventDefault());
    button.on('click', () => {
        if (!textarea || textarea.disabled || textarea.readOnly) return;
        const { selectionStart, selectionEnd, value } = textarea;
        const selected = value.slice(selectionStart, selectionEnd);
        const text = `*${selected}*`;
        textarea.focus();
        if (!document.execCommand('insertText', false, text)) {
            textarea.setRangeText(text, selectionStart, selectionEnd, 'end');
            textarea.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if (!selected) textarea.setSelectionRange(selectionStart + 1, selectionStart + 1);
    });
}

// ===== Bilingual chat: chat in English, display in the user's language =====
// Wraps the built-in Translate extension (auto-mode "both"):
//   - user input is translated to English before it reaches the model
//   - character replies are translated to the display language for the UI
//   - the user's own message stays visible in the language they typed
const BILINGUAL_LANG_FA = {
    fa: 'فارسی', en: 'انگلیسی', ar: 'عربی', tr: 'ترکی', ru: 'روسی', de: 'آلمانی',
    fr: 'فرانسوی', es: 'اسپانیایی', 'zh-CN': 'چینی (ساده)', 'zh-TW': 'چینی (سنتی)',
    ja: 'ژاپنی', ko: 'کره‌ای', hi: 'هندی', ur: 'اردو', id: 'اندونزیایی', pt: 'پرتغالی', it: 'ایتالیایی',
};
const BILINGUAL_FALLBACK_LANGS = [
    { code: 'fa', name: 'فارسی' }, { code: 'en', name: 'English' }, { code: 'ar', name: 'العربية' },
    { code: 'tr', name: 'Türkçe' }, { code: 'ru', name: 'Русский' }, { code: 'de', name: 'Deutsch' },
    { code: 'fr', name: 'Français' }, { code: 'es', name: 'Español' }, { code: 'zh-CN', name: '中文' },
    { code: 'ja', name: '日本語' }, { code: 'ko', name: '한국어' },
];

function bilingualSettings() {
    if (!extension_settings.soraya_theme || typeof extension_settings.soraya_theme !== 'object') {
        extension_settings.soraya_theme = {};
    }
    const settings = extension_settings.soraya_theme;
    if (!settings.bilingual || typeof settings.bilingual !== 'object') settings.bilingual = {};
    return settings.bilingual;
}

function bilingualDefaultLang() {
    const target = extension_settings.translate?.target_language;
    if (target && target !== 'en') return target;
    return LANG === 'fa' ? 'fa' : 'en';
}

function bilingualLang() {
    const settings = bilingualSettings();
    if (!settings.lang) settings.lang = bilingualDefaultLang();
    return settings.lang;
}

function bilingualActive() {
    const translate = extension_settings.translate;
    return Boolean(translate && translate.auto_mode === 'both' && translate.internal_language === 'en');
}

function bilingualLanguages() {
    const options = [...document.querySelectorAll('#translation_target_language option')]
        .map(option => ({ code: option.value, name: option.textContent.trim() }))
        .filter(option => option.code);
    const list = options.length ? options : BILINGUAL_FALLBACK_LANGS;
    return list.map(lang => ({
        code: lang.code,
        name: LANG === 'fa' && BILINGUAL_LANG_FA[lang.code] ? BILINGUAL_LANG_FA[lang.code] : lang.name,
    }));
}

function bilingualLangName(code) {
    const found = bilingualLanguages().find(lang => lang.code === code);
    return found ? found.name : String(code || '');
}

function syncTranslateSelects() {
    const translate = extension_settings.translate || {};
    const autoMode = document.getElementById('translation_auto_mode');
    if (autoMode) autoMode.value = translate.auto_mode || 'none';
    const targetLanguage = document.getElementById('translation_target_language');
    if (targetLanguage) targetLanguage.value = translate.target_language || 'en';
}

function updateBilingualMenu() {
    const toggle = document.getElementById('option_ton_bilingual');
    if (!toggle) return;
    const active = bilingualActive();
    toggle.classList.toggle('ton-opt-on', active);
    toggle.setAttribute('aria-pressed', String(active));
    const state = toggle.querySelector('.ton-bilingual-state');
    if (state) state.textContent = tr(active ? 'bilingualStateOn' : 'bilingualStateOff');
    const langLabel = document.querySelector('#option_ton_bilingual_lang .ton-bilingual-lang-label');
    if (langLabel) langLabel.textContent = `${tr('bilingualLang')}: ${bilingualLangName(bilingualLang())}`;
}

function initBilingualMenu() {
    const content = document.querySelector('#options .options-content');
    if (!content || document.getElementById('option_ton_bilingual')) return;

    const toggle = document.createElement('a');
    toggle.id = 'option_ton_bilingual';
    toggle.setAttribute('role', 'button');
    toggle.setAttribute('tabindex', '0');
    toggle.title = tr('bilingualChatTitle');
    toggle.innerHTML = `<i class="fa-lg fa-solid fa-language"></i><span>${esc(tr('bilingualChat'))}</span><span class="ton-bilingual-state"></span><i class="fa-solid fa-check ton-bilingual-check"></i>`;

    const lang = document.createElement('a');
    lang.id = 'option_ton_bilingual_lang';
    lang.setAttribute('role', 'button');
    lang.setAttribute('tabindex', '0');
    lang.innerHTML = `<i class="fa-lg fa-solid fa-globe"></i><span class="ton-bilingual-lang-label"></span>`;

    const translateChat = document.createElement('a');
    translateChat.id = 'option_ton_bilingual_translate';
    translateChat.setAttribute('role', 'button');
    translateChat.setAttribute('tabindex', '0');
    translateChat.innerHTML = `<i class="fa-lg fa-solid fa-wand-magic-sparkles"></i><span>${esc(tr('bilingualTranslateChat'))}</span>`;

    const separator = document.createElement('hr');

    content.prepend(separator);
    content.prepend(translateChat);
    content.prepend(lang);
    content.prepend(toggle);

    updateBilingualMenu();
}

function setBilingualLang(code) {
    if (!code) return;
    const settings = bilingualSettings();
    settings.lang = code;
    const translate = extension_settings.translate;
    if (translate && typeof translate === 'object') translate.target_language = code;
    syncTranslateSelects();
    saveSettingsDebounced();
    updateBilingualMenu();
    toastr.success(tr('bilingualLangSet', { name: bilingualLangName(code) }), '', { timeOut: 2500 });
}

function toggleBilingual() {
    const translate = extension_settings.translate;
    if (!translate || typeof translate !== 'object') {
        toastr.warning(tr('bilingualNoTranslateExt'));
        return;
    }
    const translateExtension = findExtension('translate');
    if (translateExtension && translateExtension.enabled === false) {
        toastr.warning(tr('bilingualNoTranslateExt'));
        return;
    }
    if (!bilingualActive()) {
        const lang = bilingualLang();
        translate.internal_language = 'en';
        translate.target_language = lang;
        translate.auto_mode = 'both';
        syncTranslateSelects();
        saveSettingsDebounced();
        toastr.success(tr('bilingualOnToast', { lang: bilingualLangName(lang) }), '', { timeOut: 3500 });
    } else {
        translate.auto_mode = 'none';
        syncTranslateSelects();
        saveSettingsDebounced();
        toastr.info(tr('bilingualOffToast'), '', { timeOut: 2500 });
    }
    updateBilingualMenu();
}

function closeBilingualLangSheet() {
    document.getElementById('ton-bsheet')?.remove();
}

function openBilingualLangSheet() {
    closeBilingualLangSheet();
    const current = bilingualLang();
    const rows = bilingualLanguages().map(lang => `
        <button type="button" class="ton-psheet-item${lang.code === current ? ' active' : ''}" data-blang="${esc(lang.code)}">
            <span>${esc(lang.name)}</span>
            <i class="fa-solid fa-check"></i>
        </button>`).join('');
    const sheet = document.createElement('div');
    sheet.id = 'ton-bsheet';
    sheet.innerHTML = `
        <div class="ton-psheet-backdrop" data-action="blang-close"></div>
        <div class="ton-psheet-panel" role="dialog" aria-modal="true" dir="${DIR}" lang="${LANG}">
            <div class="ton-psheet-grab"></div>
            <h3>${esc(tr('bilingualLangTitle'))}</h3>
            <p class="ton-bsheet-hint">${esc(tr('bilingualLangHint'))}</p>
            <div class="ton-psheet-list">${rows || `<div class="ton-empty">${esc(tr('bilingualNoLangs'))}</div>`}</div>
        </div>`;
    document.body.append(sheet);
}

function translateCurrentChat() {
    const button = document.getElementById('translate_chat');
    if (!button) {
        toastr.warning(tr('bilingualNoTranslateExt'));
        return;
    }
    button.click();
    toastr.info(tr('bilingualTranslateStarted'), '', { timeOut: 2500 });
}

function getUserAvatarUrl() {
    const av = personas.user_avatar;
    return av ? `User Avatars/${encodeURIComponent(av)}` : 'img/ai4.png';
}

function charImageUrl(ch) {
    return ch?.avatar && ch.avatar !== 'none' ? `characters/${encodeURIComponent(ch.avatar)}` : 'img/ai4.png';
}

function tagline(ch) {
    const c = ctx();
    let text = ch.data?.creator_notes && !/ساخته‌شده از/.test(ch.data.creator_notes) ? ch.data.creator_notes : (ch.personality || ch.description || '');
    try { text = c.substituteParams(text, c.name1, ch.name); } catch { /* ignore */ }
    text = text.replace(/\[[^\]]*\]/g, ' ').replace(/[*_#>`]/g, '').replace(/\s+/g, ' ').trim();
    return text.length > 95 ? text.slice(0, 95) + '…' : text;
}

function charTags(ch) {
    const c = ctx();
    const ids = c.tagMap?.[ch.avatar] || [];
    return ids.map(id => c.tags.find(t => t.id === id)).filter(Boolean);
}

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

// Persian UI labels read better with Persian digits; data tables keep Latin ones.
function num(value) {
    const text = String(value ?? '');
    return LANG === 'fa' ? text.replace(/\d/g, d => FA_DIGITS[Number(d)]) : text;
}

function relativeDate(ts) {
    if (!ts) return '';
    const diff = Date.now() - Number(ts);
    const minutes = Math.floor(diff / 60000);
    if (minutes < 2) return tr('justNow');
    if (minutes < 60) return tr('minutesAgo', { n: num(minutes) });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return tr('hoursAgo', { n: num(hours) });
    const d = Math.floor(diff / 86400000);
    if (d === 1) return tr('yesterday');
    if (d < 30) return tr('daysAgo', { n: num(d) });
    return tr('monthsAgo', { n: num(Math.floor(d / 30)) });
}

function renderChips() {
    const c = ctx();
    const used = new Set(c.characters.flatMap(ch => (c.tagMap?.[ch.avatar] || [])));
    const tagChips = c.tags.filter(t => used.has(t.id)).map(t => ({ key: t.id, label: t.name }));
    const chips = [
        { key: 'all', label: tr('all') },
        { key: 'recent', label: tr('recent') },
        { key: 'fav', label: tr('favorites') },
        ...tagChips,
    ];
    $('#ton-explore .ton-chips').html(chips.map(ch =>
        `<button class="ton-chip ${state.filter === ch.key ? 'active' : ''}" data-filter="${esc(ch.key)}">${esc(ch.label)}</button>`).join(''));
}

function filteredCharacters() {
    const c = ctx();
    let list = c.characters.map((ch, i) => ({ ch, i }));
    const q = state.search.trim().toLowerCase();
    if (q) list = list.filter(({ ch }) => `${ch.name} ${ch.description} ${ch.personality}`.toLowerCase().includes(q));
    if (state.filter === 'fav') list = list.filter(({ ch }) => ch.fav || ch.data?.extensions?.fav);
    else if (state.filter === 'recent') list = list.filter(({ ch }) => ch.date_last_chat).sort((a, b) => b.ch.date_last_chat - a.ch.date_last_chat);
    else if (state.filter !== 'all') list = list.filter(({ ch }) => (c.tagMap?.[ch.avatar] || []).includes(state.filter));
    if (state.filter === 'all') list.sort((a, b) => (b.ch.date_last_chat || 0) - (a.ch.date_last_chat || 0));
    if (state.exploreSort === 'name') {
        const locale = LANG === 'fa' ? 'fa' : 'en';
        list.sort((a, b) => String(a.ch.name || '').localeCompare(String(b.ch.name || ''), locale));
    }
    return list;
}

// The meta line exists twice on purpose: `d` sits in the body for the desktop card,
// `m` overlays the picture on phones, where the text sits under the image instead.
function cardHtml(ch, i) {
    const tags = charTags(ch).slice(0, 3).map(t => `<span class="ton-tag">${esc(t.name)}</span>`).join('');
    const last = relativeDate(ch.date_last_chat);
    const meta = (variant) => last
        ? `<div class="ton-card-meta ton-card-meta-${variant}"><i class="fa-regular fa-comment"></i> ${last}</div>`
        : '';
    return `
    <article class="ton-card" data-chid="${i}" tabindex="0">
        <div class="ton-card-media">
            <img loading="lazy" src="${charImageUrl(ch)}" alt="">
            <div class="ton-card-shade"></div>
            ${meta('m')}
        </div>
        <div class="ton-card-body">
            ${meta('d')}
            <h3>${esc(ch.name)}</h3>
            <p>${esc(tagline(ch))}</p>
            <div class="ton-card-tags">${tags}</div>
        </div>
    </article>`;
}

function createCardHtml() {
    return `
    <article class="ton-card ton-card-new" data-action="create" tabindex="0">
        <div class="ton-new-inner"><i class="fa-solid fa-plus"></i><span>${tr('newCharacter')}</span></div>
    </article>`;
}

const downloadingCharacters = new Map();
let lastImportedCharacter = null;

function renderRecentCharacters() {
    const grid = document.querySelector('#ton-explore [data-grid="recent"]');
    if (!grid) return;
    const list = filteredCharacters();
    if (lastImportedCharacter && state.exploreSort === 'recent') {
        const index = list.findIndex(({ ch }) => ch.avatar === lastImportedCharacter);
        if (index > 0) list.unshift(list.splice(index, 1)[0]);
    }
    const cards = list.map(({ ch, i }) => cardHtml(ch, i)).join('');
    const loading = [...downloadingCharacters.values()].map(name => `<div class="ton-card ton-download-card" role="status"><span class="ton-download-spinner" aria-hidden="true"></span><span>${esc(tr('characterDownloading', { name }))}</span></div>`).join('');
    $('#ton-explore .ton-sort')
        .toggleClass('on', state.exploreSort === 'name')
        .attr('title', state.exploreSort === 'name' ? tr('sortName') : tr('sortRecent'));
    grid.innerHTML = loading + cards + createCardHtml() + (list.length || downloadingCharacters.size ? '' : `<div class="ton-empty">${tr('noCharacters')}</div>`);
}

// ===== Soraya Store shelves (merged into Explore) =====
function storeApi() {
    const store = window.sorayaStore;
    return store && typeof store === 'object' ? store : null;
}

function storeReady() {
    const store = storeApi();
    if (!store) return false;
    return typeof store.isEnabled !== 'function' || store.isEnabled();
}

let storeUnsub = null;

/** Subscribes once to catalog updates so the shelves follow the store. */
function bindStore() {
    const store = storeApi();
    if (!store || storeUnsub || typeof store.onCatalogChange !== 'function') return;
    storeUnsub = store.onCatalogChange(() => {
        if (state.view === 'explore') {
            renderSuggested();
            renderWorlds();
        }
    });
}

function storeAbsolute(path) {
    const store = storeApi();
    try {
        return store?.resolve ? store.resolve(path) : new URL(path, document.baseURI).href;
    } catch {
        return path;
    }
}

function storeMatches(item, query) {
    if (!query) return true;
    const haystack = `${item.name || ''} ${item.tagline || ''} ${item.description || ''} ${(item.tags || []).join(' ')}`.toLowerCase();
    return haystack.includes(query);
}

function storeCharacterCard(item, added) {
    const tags = (item.tags || []).slice(0, 3).map(t => `<span class="ton-tag">${esc(t)}</span>`).join('');
    return `
    <article class="ton-card ton-store-card${added ? ' is-added' : ''}" data-store-id="${esc(item.id)}" data-store-kind="character" tabindex="0">
        <div class="ton-card-media">
            <img loading="lazy" src="${esc(storeAbsolute(item.thumbnail))}" alt="">
            <div class="ton-card-shade"></div>
            <span class="ton-store-badge">${added ? tr('addedBadge') : tr('storeBadge')}</span>
        </div>
        <div class="ton-card-body">
            <h3>${esc(item.name)}</h3>
            <p>${esc(item.tagline || item.description || '')}</p>
            <div class="ton-card-tags">${tags}</div>
        </div>
    </article>`;
}

function renderSuggested() {
    const shelf = document.querySelector('#ton-explore [data-shelf="suggested"]');
    if (!shelf) return;
    const store = storeApi();
    if (!storeReady()) { shelf.hidden = true; return; }
    shelf.hidden = false;

    const grid = shelf.querySelector('[data-grid="suggested"]');
    const stateBox = shelf.querySelector('.ton-shelf-state');
    const catalog = store.catalog;
    if (!catalog) {
        grid.innerHTML = '';
        if (stateBox) {
            stateBox.hidden = false;
            stateBox.textContent = store.error ? tr('storeEmpty') : tr('storeLoading');
        }
        if (!store.error && typeof store.ensureCatalog === 'function') store.ensureCatalog().catch(() => {});
        return;
    }
    if (stateBox) stateBox.hidden = true;

    const query = state.search.trim().toLowerCase();
    const localNames = new Set();
    for (const ch of ctx().characters || []) {
        localNames.add(String(ch.name || '').trim().toLowerCase());
        if (ch.avatar) localNames.add(String(ch.avatar).replace(/\.[^.]+$/, '').toLowerCase());
    }
    const list = (catalog.characters || []).filter(item => storeMatches(item, query));
    grid.innerHTML = list.map(item => {
        const added = localNames.has(String(item.name || '').trim().toLowerCase()) || localNames.has(String(item.id || '').trim().toLowerCase());
        return storeCharacterCard(item, added);
    }).join('')
        || `<div class="ton-empty">${esc(tr('storeEmpty'))}</div>`;
}

// ===== Worlds & lorebooks =====
const worldInfoCache = new Map();

function worldCovers() {
    if (!extension_settings.soraya_theme || typeof extension_settings.soraya_theme !== 'object') {
        extension_settings.soraya_theme = {};
    }
    const settings = extension_settings.soraya_theme;
    if (!settings.worldCovers || typeof settings.worldCovers !== 'object') settings.worldCovers = {};
    return settings.worldCovers;
}

function worldCoverUrl(name) {
    const url = worldCovers()[name];
    return url ? String(url) : '';
}

function setWorldCover(name, url) {
    const covers = worldCovers();
    const previous = covers[name];
    if (url) covers[name] = url;
    else delete covers[name];
    saveSettingsDebounced();
    if (previous && previous !== url) deleteWorldCoverFile(previous).catch(() => {});
}

async function deleteWorldCoverFile(url) {
    const path = String(url || '').replace(/^\/+/, '');
    if (!path.startsWith('user/files/ton-world-cover-')) return;
    await fetch('/api/files/delete', {
        method: 'POST',
        headers: ctx().getRequestHeaders(),
        body: JSON.stringify({ path }),
    });
}

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '');
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

function hashName(text) {
    let hash = 0;
    for (const char of String(text)) hash = (hash * 31 + char.codePointAt(0)) >>> 0;
    return hash.toString(16);
}

async function uploadWorldCover(name, file) {
    const ext = (String(file.name || '').split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
    const fileName = `ton-world-cover-${hashName(name)}.${ext}`;
    const data = await fileToBase64(file);
    const response = await fetch('/api/files/upload', {
        method: 'POST',
        headers: ctx().getRequestHeaders(),
        body: JSON.stringify({ name: fileName, data }),
    });
    if (!response.ok) throw new Error(await response.text());
    const result = await response.json();
    const path = String(result.path || '');
    return path.startsWith('/') ? path : `/${path}`;
}

async function worldInfoMeta(name) {
    if (worldInfoCache.has(name)) return worldInfoCache.get(name);
    const meta = { entries: 0, description: '' };
    try {
        const data = await ctx().loadWorldInfo(name);
        const entries = data?.entries ? Object.values(data.entries) : [];
        meta.entries = entries.length;
        const first = entries.find(entry => entry?.comment) || entries[0];
        meta.description = String(first?.comment || '').slice(0, 95);
    } catch { /* world may be unreadable; still show its name */ }
    worldInfoCache.set(name, meta);
    return meta;
}

function localWorldCard(name, meta) {
    const cover = worldCoverUrl(name);
    return `
    <article class="ton-card ton-world-card${cover ? '' : ' no-cover'}" data-world="${esc(name)}" tabindex="0">
        <div class="ton-card-media">
            ${cover ? `<img loading="lazy" src="${esc(cover)}" alt="">` : `<span class="ton-world-icon"><i class="fa-solid fa-book-atlas"></i></span>`}
            <div class="ton-card-shade"></div>
            <span class="ton-world-badge"><i class="fa-solid fa-book-atlas"></i> ${esc(tr('worldBadge'))}</span>
            <button type="button" class="ton-world-cover-btn" data-action="world-cover" data-world="${esc(name)}" title="${esc(tr('worldCoverSet'))}" aria-label="${esc(tr('worldCoverSet'))}"><i class="fa-solid fa-camera"></i></button>
            ${cover ? `<button type="button" class="ton-world-cover-remove" data-action="world-cover-remove" data-world="${esc(name)}" title="${esc(tr('worldCoverRemove'))}" aria-label="${esc(tr('worldCoverRemove'))}"><i class="fa-solid fa-xmark"></i></button>` : ''}
        </div>
        <div class="ton-card-body">
            <h3>${esc(name)}</h3>
            <p>${meta.entries ? esc(tr('worldEntries', { n: num(meta.entries) })) : esc(meta.description)}</p>
        </div>
    </article>`;
}

function storeWorldCard(item) {
    const tags = (item.tags || []).slice(0, 3).map(t => `<span class="ton-tag">${esc(t)}</span>`).join('');
    return `
    <article class="ton-card ton-world-card ton-store-card" data-store-id="${esc(item.id)}" data-store-kind="world" tabindex="0">
        <div class="ton-card-media">
            <img loading="lazy" src="${esc(storeAbsolute(item.thumbnail))}" alt="">
            <div class="ton-card-shade"></div>
            <span class="ton-world-badge ton-store-badge"><i class="fa-solid fa-cloud"></i> ${esc(tr('storeBadge'))}</span>
        </div>
        <div class="ton-card-body">
            <h3>${esc(item.name)}</h3>
            <p>${esc(item.tagline || item.description || '')}</p>
            <div class="ton-card-tags">${tags}</div>
        </div>
    </article>`;
}

let worldsRenderToken = 0;

async function renderWorlds() {
    const token = ++worldsRenderToken;
    const grid = document.querySelector('#ton-explore [data-grid="worlds"]');
    if (!grid) return;

    const query = state.search.trim().toLowerCase();
    const names = Array.isArray(ctx().getWorldInfoNames?.()) ? ctx().getWorldInfoNames() : [];
    const local = await Promise.all(names.map(async name => ({ name, meta: await worldInfoMeta(name) })));
    if (token !== worldsRenderToken) return;
    const localNames = new Set(names.map(name => String(name).trim().toLowerCase()));

    let storeWorlds = [];
    const store = storeApi();
    if (storeReady()) {
        const catalog = store.catalog;
        if (catalog?.worlds) {
            storeWorlds = catalog.worlds.filter(item => {
                const keys = [item.name, item.id].map(value => String(value || '').trim().toLowerCase()).filter(Boolean);
                return !keys.some(key => localNames.has(key)) && storeMatches(item, query);
            });
        } else if (!store.error && typeof store.ensureCatalog === 'function') {
            store.ensureCatalog().catch(() => {});
        }
    }

    const cards = [];
    for (const { name, meta } of local) {
        if (!query || String(name).toLowerCase().includes(query)) cards.push(localWorldCard(name, meta));
    }
    for (const item of storeWorlds) cards.push(storeWorldCard(item));

    grid.innerHTML = cards.join('') || `<div class="ton-empty">${esc(tr('worldEmpty'))}</div>`;
}

function openWorld(name) {
    if (!name) return;
    closeAllDrawers();
    toggleDrawer('worlds');
    setTimeout(() => {
        const $option = $('#world_editor_select option').filter(function () { return $(this).text() === name; }).first();
        if ($option.length) $('#world_editor_select').val($option.val()).trigger('change');
    }, 300);
}

function pickWorldCover(name) {
    if (!name) return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.addEventListener('change', async () => {
        const file = input.files && input.files[0];
        if (!file) return;
        try {
            const url = await uploadWorldCover(name, file);
            setWorldCover(name, url);
            renderWorlds();
            toastr.success(tr('worldCoverSaved'));
        } catch (error) {
            console.warn('Soraya: world cover upload failed', error);
            toastr.error(tr('worldCoverFail'));
        }
    }, { once: true });
    input.click();
}

async function importStoreCard(card) {
    const store = storeApi();
    if (!store || typeof store.importItem !== 'function') return;
    const kind = card.getAttribute('data-store-kind') === 'world' ? 'world' : 'character';
    const id = card.getAttribute('data-store-id');
    const list = (store.catalog?.[kind === 'world' ? 'worlds' : 'characters'] || []);
    const item = list.find(entry => String(entry.id) === String(id));
    if (!item) return;

    if (kind === 'character' && card.classList.contains('is-added')) {
        const target = String(item.name || '').trim().toLowerCase();
        const targetId = String(item.id || '').trim().toLowerCase();
        const index = (ctx().characters || []).findIndex(ch => {
            const name = String(ch.name || '').trim().toLowerCase();
            const avatar = ch.avatar ? String(ch.avatar).replace(/\.[^.]+$/, '').toLowerCase() : '';
            return name === target || (targetId && avatar === targetId);
        });
        if (index >= 0) { openCharacter(index); return; }
    }

    if (kind === 'character' && downloadingCharacters.has(id)) return;
    if (kind === 'character') {
        downloadingCharacters.set(id, item.name);
        renderRecentCharacters();
    }
    card.classList.add('is-busy');
    try {
        await store.importItem(item);
        if (kind === 'character') {
            const target = String(item.name || '').trim().toLowerCase();
            const targetId = String(item.id || '').trim().toLowerCase();
            const imported = (ctx().characters || []).find(ch =>
                String(ch.name || '').trim().toLowerCase() === target ||
                (targetId && String(ch.avatar || '').replace(/\.[^.]+$/, '').toLowerCase() === targetId));
            if (imported) lastImportedCharacter = imported.avatar;
        }
    } catch (error) {
        console.warn('Soraya: store import failed', error);
    } finally {
        if (kind === 'character') downloadingCharacters.delete(id);
        card.classList.remove('is-busy');
        renderExplore();
    }
}

function renderHero() {
    const c = ctx();
    const recent = [...c.characters].sort((a, b) => (b.date_last_chat || 0) - (a.date_last_chat || 0))[0];
    const $hero = $('#ton-explore .ton-hero');
    if (!recent) { $hero.find('.ton-hero-btn').hide(); return; }
    const idx = c.characters.indexOf(recent);
    $hero.find('.ton-hero-btn').show().attr('data-chid', idx).find('span').text(tr('chatWith', { name: recent.name }));
    $hero.find('.ton-hero-pic').css('background-image', `url("${charImageUrl(recent)}")`);
}

function renderProfile() {
    $('#ton-side .ton-profile-img').attr('src', getUserAvatarUrl());
    $('#ton-side .ton-profile-name').text(ctx().name1 || tr('userFallback'));
}

function renderChatList() {
    const c = ctx();
    const list = c.characters
        .map((ch, i) => ({ ch, i }))
        .filter(({ ch }) => ch.date_last_chat)
        .sort((a, b) => b.ch.date_last_chat - a.ch.date_last_chat)
        .slice(0, 12);
    const current = String(c.characterId ?? '');
    $('#ton-side .ton-chats').html(list.map(({ ch, i }) => `
        <button class="ton-chat-item ${String(i) === current && state.view === 'chat' ? 'active' : ''}" data-chid="${i}" title="${esc(ch.name)}">
            <img src="${charImageUrl(ch)}" alt=""><span>${esc(ch.name)}</span>
        </button>`).join('') || `<div class="ton-chats-empty">${tr('noChats')}</div>`);
}

let chatCountReq = 0;
async function renderCharPanel() {
    const c = ctx();
    const ch = c.characters[c.characterId];
    if (!ch) return;
    const img = charImageUrl(ch);
    $('#ton-charpanel .ton-cp-pic').css('background-image', `url("${img}")`);
    $('#ton-chatbg').css('background-image', `url("${img}")`);
    $('#ton-charpanel .ton-cp-name span').text(ch.name);
    $('#ton-charpanel .ton-cp-tags').html(charTags(ch).map(t => `<span class="ton-tag">${esc(t.name)}</span>`).join(''));
    $('#ton-charpanel .ton-cp-desc').text(tagline(ch));
    $('#ton-charpanel [data-stat="msgs"]').text((c.chat || []).filter(m => !m.is_system).length);
    $('#ton-charpanel [data-stat="last"]').text(relativeDate(ch.date_last_chat) || '–');
    renderFav(isFav(ch));
    const req = ++chatCountReq;
    try {
        const r = await fetch('/api/characters/chats', { method: 'POST', headers: c.getRequestHeaders(), body: JSON.stringify({ avatar_url: ch.avatar, simple: true }) });
        const data = await r.json();
        if (req === chatCountReq) $('#ton-charpanel [data-stat="chats"]').text(Array.isArray(data) ? data.length : Object.keys(data || {}).length);
    } catch { /* ignore */ }
}

function isFav(ch) {
    return !!(ch && (ch.fav === true || ch.fav === 'true' || ch.data?.extensions?.fav));
}

function renderFav(on) {
    $('#ton-charpanel .ton-cp-fav')
        .toggleClass('on', on)
        .find('i').attr('class', on ? 'fa-solid fa-heart' : 'fa-regular fa-heart').end()
        .find('span').text(on ? tr('favorited') : tr('addFav'));
}

function toggleFav() {
    // SillyTavern's own favorite button edits the currently selected character and saves it.
    const $btn = $('#favorite_button');
    if (!$btn.length) return;
    const next = !$btn.hasClass('fav_on');
    $btn.trigger('click');
    renderFav(next);
}

// Small per-paragraph copy buttons in character replies.
function decorateParagraphs() {
    document.querySelectorAll('#chat .mes[is_user="false"] .mes_text > p').forEach(p => {
        if (p.querySelector(':scope > .ton-ptools') || !p.textContent.trim()) return;
        const tools = document.createElement('span');
        tools.className = 'ton-ptools';
        tools.contentEditable = 'false';
        tools.innerHTML = `<button class="ton-pcopy" title="${esc(tr('copyParagraph'))}"><i class="fa-regular fa-copy"></i></button>`;
        p.prepend(tools);
    });
}

const MEMORY_CHAR_CAP = 280;

function messagePlainText(mes) {
    const clone = mes.querySelector('.mes_text')?.cloneNode(true);
    if (!clone) return '';
    clone.querySelectorAll('.ton-ptools, .ton-membar, img').forEach(node => node.remove());
    return clone.textContent.replace(/\s+/g, ' ').trim();
}

function decorateMemoryButtons() {
    document.querySelectorAll('#chat .mes').forEach(mes => {
        if (mes.getAttribute('is_system') === 'true' || mes.querySelector(':scope .ton-membar')) return;
        const block = mes.querySelector('.mes_block') || mes;
        const bar = document.createElement('div');
        bar.className = 'ton-membar';
        bar.contentEditable = 'false';
        bar.innerHTML = `<button type="button" class="ton-membtn" title="${esc(tr('memoryTitle'))}"><i class="fa-solid fa-bookmark"></i> ${tr('memory')}</button>`;
        bar.querySelector('button').addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            const tag = window.prompt(tr('memoryPrompt'));
            if (!tag || !tag.trim()) return;
            let text = messagePlainText(mes);
            if (!text) {
                toastr.warning(tr('memoryNoText'));
                return;
            }
            const shortened = [...text].length > MEMORY_CHAR_CAP;
            if (shortened) text = [...text].slice(0, MEMORY_CHAR_CAP).join('').trim() + '…';
            await saveTaggedMemory(tag, text);
            if (shortened) toastr.info(tr('memoryShort'));
        });
        block.appendChild(bar);
    });
}

// ===== First message: edit + AI scenario =====
function firstMessageEl() {
    const el = document.querySelector('#chat .mes[mesid="0"]');
    if (!el) return null;
    if (el.getAttribute('is_user') === 'true' || el.getAttribute('is_system') === 'true') return null;
    return el;
}

function decorateFirstMessage() {
    const mes = firstMessageEl();
    if (!mes || mes.querySelector('.ton-firstbar')) return;
    const block = mes.querySelector('.mes_block') || mes;
    const bar = document.createElement('div');
    bar.className = 'ton-firstbar';
    bar.contentEditable = 'false';
    bar.dir = DIR;
    bar.innerHTML = `
        <button type="button" class="ton-firstbtn" data-ton-first="edit" title="${esc(tr('firstMsgEditTitle'))}">
            <i class="fa-solid fa-pen"></i><span>${esc(tr('firstMsgEdit'))}</span>
        </button>
        <button type="button" class="ton-firstbtn" data-ton-first="scenario" title="${esc(tr('scenarioTitle'))}">
            <i class="fa-solid fa-wand-magic-sparkles"></i><span>${esc(tr('scenario'))}</span>
        </button>`;
    block.appendChild(bar);
}

function editFirstMessage() {
    const mes = firstMessageEl();
    if (!mes) return;
    const edit = mes.querySelector('.mes_edit');
    if (edit) $(edit).trigger('click');
}

function buildScenarioPrompt({ name, description, personality, scenario, firstMessage, suggestion }) {
    const clip = (text, max) => {
        const s = String(text || '').trim();
        return s.length > max ? s.slice(0, max) + '…' : s;
    };
    if (LANG === 'fa') {
        return {
            systemPrompt: 'تو یک نویسندهٔ سناریوی نقش‌آفرینی هستی. بر اساس مشخصات کاراکتر و پیشنهاد کاربر، یک صحنهٔ آغازین (سناریو) جذاب و توصیفی به زبان فارسی بنویس. فقط متن سناریو را بنویس؛ هیچ توضیح، عنوان یا مقدمه‌ای اضافه نکن.',
            prompt: [
                `نام کاراکتر: ${name}`,
                description ? `توصیف کاراکتر: ${clip(description, 1500)}` : '',
                personality ? `شخصیت: ${clip(personality, 800)}` : '',
                scenario ? `سناریوی اصلی: ${clip(scenario, 800)}` : '',
                firstMessage ? `پیام اول فعلی (برای لحن): ${clip(firstMessage, 1200)}` : '',
                `پیشنهاد کاربر برای سناریو: ${suggestion}`,
                'حالا سناریوی آغازین را به زبان فارسی و در لحن کاراکتر بنویس.',
            ].filter(Boolean).join('\n\n'),
        };
    }
    return {
        systemPrompt: 'You are a roleplay scenario writer. Based on the character details and the user suggestion, write an engaging opening scene (scenario). Output only the scenario text, with no extra explanation or title.',
        prompt: [
            `Character name: ${name}`,
            description ? `Description: ${clip(description, 1500)}` : '',
            personality ? `Personality: ${clip(personality, 800)}` : '',
            scenario ? `Scenario: ${clip(scenario, 800)}` : '',
            firstMessage ? `Current first message (for tone): ${clip(firstMessage, 1200)}` : '',
            `User suggestion for the scenario: ${suggestion}`,
            'Now write the opening scenario in the character voice.',
        ].filter(Boolean).join('\n\n'),
    };
}

async function applyScenarioToFirstMessage(text) {
    const c = ctx();
    const msg = c.chat?.[0];
    if (!msg || msg.is_user) return false;
    if (!Array.isArray(msg.swipes)) {
        msg.swipes = [msg.mes ?? ''];
        msg.swipe_id = 0;
        msg.swipe_info = [{ send_date: msg.send_date, extra: {} }];
    }
    if (!Array.isArray(msg.swipe_info)) {
        msg.swipe_info = msg.swipes.map(() => ({ send_date: msg.send_date, extra: {} }));
    }
    msg.swipes.push(text);
    msg.swipe_info.push({ send_date: new Date().toISOString(), extra: {} });
    msg.swipe_id = msg.swipes.length - 1;
    msg.mes = text;
    c.updateMessageBlock(0, msg);
    try { c.swipe?.refresh?.(true); } catch { /* ignore */ }
    await c.saveChat();
    return true;
}

let scenarioBusy = false;

async function createScenario() {
    if (scenarioBusy || isGenerating()) return;
    const c = ctx();
    if (!c.chat?.length || !c.chat[0] || c.chat[0].is_user) {
        toastr.warning(tr('scenarioNoChar'));
        return;
    }
    let suggestion;
    try {
        suggestion = await c.callGenericPopup(
            tr('scenarioPromptText'),
            c.POPUP_TYPE.INPUT,
            '',
            { rows: 3, placeholder: tr('scenarioPlaceholder'), okButton: tr('scenarioOk'), cancelButton: tr('cancel') },
        );
    } catch (e) {
        console.error('[soraya] scenario prompt failed', e);
        return;
    }
    if (suggestion === null || suggestion === undefined || suggestion === false) return;
    const idea = String(suggestion).trim();
    if (!idea) {
        toastr.warning(tr('scenarioNeedSuggestion'));
        return;
    }

    const fields = (typeof c.getCharacterCardFields === 'function' ? c.getCharacterCardFields() : {}) || {};
    const name = String(c.name2 || '').trim() || tr('userFallback');
    const { systemPrompt, prompt } = buildScenarioPrompt({
        name,
        description: fields.description,
        personality: fields.personality,
        scenario: fields.scenario,
        firstMessage: fields.firstMessage,
        suggestion: idea,
    });

    scenarioBusy = true;
    document.body.classList.add('ton-scenario-busy');
    const btn = document.querySelector('#chat .ton-firstbar [data-ton-first="scenario"]');
    if (btn) btn.disabled = true;
    toastr.info(tr('scenarioGenerating'), '', { timeOut: 4000 });
    let text = '';
    try {
        text = await c.generateRaw({ systemPrompt, prompt, responseLength: 800 });
    } catch (e) {
        console.error('[soraya] scenario generation failed', e);
        toastr.error(tr('scenarioFailed'));
    } finally {
        scenarioBusy = false;
        document.body.classList.remove('ton-scenario-busy');
        const b = document.querySelector('#chat .ton-firstbar [data-ton-first="scenario"]');
        if (b) b.disabled = false;
    }
    text = String(text || '').trim();
    if (!text) return;
    const ok = await applyScenarioToFirstMessage(text);
    if (ok) toastr.success(tr('scenarioDone'));
}

let decorateTimer = null;
function scheduleDecorate() {
    clearTimeout(decorateTimer);
    decorateTimer = setTimeout(() => { decorateParagraphs(); decorateFirstMessage(); decorateMemoryButtons(); updateActions(); }, 120);
}

function isOverlayPanel() {
    return window.matchMedia('(max-width: 1300px)').matches;
}

function applyPanelPref() {
    const pref = localStorage.getItem('ton_cp_hidden');
    // Docked: shown unless explicitly hidden. Overlay: hidden unless explicitly opened.
    const hidden = pref === '1' || (isOverlayPanel() && pref !== '0');
    document.body.classList.toggle('ton-cp-hidden', hidden);
}

// ===== Swipe guard: diagonal scrolling must not swipe the reply =====
// SillyTavern's swiped-events library fires a swipe for any touch that ends even
// slightly horizontal-dominant after 20px of travel, so a diagonal flick while
// scrolling regenerates the last message. Those events are cancelable and bubble
// from the touched element, so the gesture is re-checked from its own coordinates
// and anything that is not a deliberate horizontal swipe is stopped before
// SillyTavern's handler runs. Touch devices only; the keyboard and button swipes
// are untouched.
const SWIPE_MIN_X = 56;      // pixels of horizontal travel
const SWIPE_MIN_RATIO = 2.5; // horizontal must beat vertical by this factor (~22° off level)

function initSwipeGuard() {
    const guard = (event) => {
        const start = event.target instanceof Element ? event.target : null;
        if (!start || !start.closest('#sheld')) return;
        const d = event.detail || {};
        if (![d.xStart, d.xEnd, d.yStart, d.yEnd].every((n) => Number.isFinite(n) && n >= 0)) return;
        const x = Math.abs(d.xEnd - d.xStart);
        const y = Math.abs(d.yEnd - d.yStart);
        if (x >= SWIPE_MIN_X && x >= y * SWIPE_MIN_RATIO) return;
        event.stopPropagation();
        event.preventDefault();
    };
    document.addEventListener('swiped-left', guard, true);
    document.addEventListener('swiped-right', guard, true);
}

function isGenerating() {
    return document.body.dataset.generating === 'true' || $('#mes_stop').is(':visible');
}

function replyLabel() {
    const name = String(ctx().name2 || '').trim();
    if (!name || name === 'SillyTavern System') return tr('replying');
    return tr('replyingName', { name });
}

function clearReply() {
    state.replying = false;
    state.replyLive = false;
    state.replyToken++;
    clearTimeout(state.replyTimer);
    updateActions();
}

// Show the status immediately, then drop it if a reply never actually starts.
function expectReply() {
    if (state.view !== 'chat') return;
    state.replying = true;
    const token = ++state.replyToken;
    updateActions();
    clearTimeout(state.replyTimer);
    state.replyTimer = setTimeout(() => {
        if (state.replyToken !== token || state.replyLive || isGenerating()) return;
        state.replying = false;
        updateActions();
    }, 3000);
}

function watchReply() {
    clearTimeout(state.replyTimer);
    const token = state.replyToken;
    const started = Date.now();
    let sawBusy = false;
    const tick = () => {
        if (state.replyToken !== token) return;
        const busy = isGenerating();
        if (busy) sawBusy = true;
        const gaveUp = !sawBusy && Date.now() - started > 20000;
        if ((sawBusy && !busy) || gaveUp) {
            clearReply();
            return;
        }
        state.replyTimer = setTimeout(tick, 300);
    };
    state.replyTimer = setTimeout(tick, 300);
}

function updateActions() {
    const c = ctx();
    const last = (c.chat || []).filter(m => !m.is_system).at(-1);
    const replying = state.replying && state.view === 'chat';
    const inChat = state.view === 'chat' && (!!last || replying);
    $('#ton-actions').toggleClass('show', inChat);
    $('#ton-actions').toggleClass('replying', replying);
    $('#ton-typing-label').text(replyLabel());
    const showPills = inChat && !replying && !!last && !last.is_user;
    $('#ton-actions .ton-pills').css('display', showPills ? 'flex' : 'none');
    $('#ton-actions [data-action]').prop('disabled', replying || isGenerating());
    if (replying) $('#ton-actions .ton-mestools').empty();
    else renderMesTools();
}

// New candidate of the last reply. Uses SillyTavern's swipe, so the previous text stays and can be switched back to.
function rerollLastMessage() {
    const swipe = document.querySelector('#chat .mes.last_mes .swipe_right');
    if (!swipe) return;
    $(swipe).trigger('click');
}

// Next reply as its own message. The current reply stays as it is, and any draft in the box is kept.
function continueLastMessage() {
    $('#option_continue').trigger('click');
}

// Proxy buttons for the last message's own toolbar, shown in the bottom row.
// Each proxy clicks the real SillyTavern button, so all built-in behaviour keeps working.
function renderMesTools() {
    const $box = $('#ton-actions .ton-mestools').empty();
    const lastMes = document.querySelector('#chat .mes.last_mes');
    if (!lastMes) return;
    const buttons = [...lastMes.querySelectorAll('.mes_buttons .mes_button')]
        .filter(b => !b.classList.contains('extraMesButtonsHint') && getComputedStyle(b).display !== 'none');
    buttons.forEach((real, i) => {
        const icon = [...real.classList].filter(c => c.startsWith('fa-')).join(' ');
        const title = real.getAttribute('title') || '';
        $('<button class="ton-mestool"></button>')
            .attr({ title, 'data-idx': i })
            .html(`<i class="${icon}"></i>`)
            .on('click', (e) => { e.stopPropagation(); $(real).trigger('click'); setTimeout(updateActions, 300); })
            .appendTo($box);
    });
}

function renderChatSide() {
    renderChatList();
    if (state.view === 'chat') { renderCharPanel(); updateActions(); }
}

function renderExplore() {
    renderHero();
    renderChips();
    bindStore();
    renderSuggested();
    renderRecentCharacters();
    renderWorlds();
}

function renderProfilePage() {
    const c = ctx();
    const all = c.characters || [];
    const favs = all.filter(ch => isFav(ch));
    const withPic = all.filter(ch => ch.avatar && ch.avatar !== 'none');
    const chats = all.filter(ch => ch.date_last_chat).length;
    $('#ton-profile .ton-avatar').attr('src', getUserAvatarUrl());
    $('#ton-profile .ton-profile-title').text(c.name1 || tr('userFallback'));
    $('#ton-profile [data-pstat="creations"]').text(all.length);
    $('#ton-profile [data-pstat="favorites"]').text(favs.length);
    $('#ton-profile [data-pstat="interactions"]').text(chats);
    let list;
    if (state.profileTab === 'collect') list = favs;
    else if (state.profileTab === 'gallery') list = withPic;
    else list = all;
    $('#ton-profile .ton-ptab').removeClass('active');
    $(`#ton-profile .ton-ptab[data-ptab="${state.profileTab}"]`).addClass('active');
    const cards = list.map(ch => cardHtml(ch, all.indexOf(ch))).join('');
    const create = state.profileTab === 'creations' ? createCardHtml() : '';
    const emptyMsg = state.profileTab === 'collect' ? tr('noCollect') : state.profileTab === 'gallery' ? tr('noGallery') : tr('noCharacters');
    $('#ton-profile .ton-phub-btn[data-action="store"]').toggle(storeReady());
    $('#ton-profile .ton-profile-grid').html(cards + create + (list.length ? '' : `<div class="ton-empty">${esc(emptyMsg)}</div>`));
}

const SETTINGS_GROUPS = () => [
    { title: tr('grpPersonalization'), rows: [
        { icon: 'fa-user-gear', label: tr('ui'), type: 'drawer', key: 'ui' },
        { icon: 'fa-face-smile', label: tr('personas'), type: 'drawer', key: 'personas' },
        { icon: 'fa-image', label: tr('backgrounds'), type: 'drawer', key: 'backgrounds' },
        { icon: 'fa-language', label: tr('rowLanguage'), type: 'drawer', key: 'ui' },
    ] },
    { title: tr('grpChat'), rows: [
        { icon: 'fa-plug', label: tr('api'), type: 'drawer', key: 'api' },
        { icon: 'fa-sliders', label: tr('ai'), type: 'drawer', key: 'ai' },
        { icon: 'fa-font', label: tr('formatting'), type: 'drawer', key: 'formatting' },
    ] },
    { title: tr('grpContent'), rows: [
        { icon: 'fa-address-card', label: tr('characters'), type: 'drawer', key: 'characters' },
        { icon: 'fa-book-atlas', label: tr('worlds'), type: 'drawer', key: 'worlds' },
        { icon: 'fa-cubes', label: tr('extensions'), type: 'drawer', key: 'extensions' },
    ] },
    { title: tr('grpAccount'), rows: [
        { icon: 'fa-user', label: tr('myProfile'), type: 'view', key: 'profile' },
        { icon: 'fa-circle-info', label: tr('rowAbout'), type: 'drawer', key: 'ui' },
        { icon: 'fa-right-from-bracket', label: tr('rowLogout'), type: 'logout', key: '' },
    ] },
];

function renderSettingsPage() {
    const html = SETTINGS_GROUPS().map(g => `
        <section class="ton-set-group">
            <h2 class="ton-set-group-title">${esc(g.title)}</h2>
            <div class="ton-set-rows">
                ${g.rows.map(r => `<button class="ton-set-row" data-act-type="${r.type}" data-act-key="${r.key}">
                    <i class="fa-solid ${r.icon} fa-fw"></i><span>${esc(r.label)}</span><i class="fa-solid fa-chevron-right ton-set-chev"></i>
                </button>`).join('')}
            </div>
        </section>`).join('');
    $('#ton-settings .ton-settings-inner').html(html);
}

// A separate "recent chats" view inside the Explore column, distinct from the character grid.
// On phones it is the Chats screen: two tabs (recent chats / all characters) and a search field.
function renderRecentList() {
    const c = ctx();
    const isChars = state.chatsTab === 'chars';
    const q = state.chatSearch.trim().toLowerCase();
    let list = c.characters.map((ch, i) => ({ ch, i }));
    if (!isChars) list = list.filter(({ ch }) => ch.date_last_chat);
    list.sort((a, b) => (b.ch.date_last_chat || 0) - (a.ch.date_last_chat || 0));
    if (q) list = list.filter(({ ch }) => `${ch.name} ${tagline(ch)}`.toLowerCase().includes(q));

    $('#soraya-recent .ton-mtab').removeClass('active');
    $(`#soraya-recent .ton-mtab[data-mtab="${state.chatsTab}"]`).addClass('active');

    const $list = $('#soraya-recent .soraya-recent-list').empty();
    if (!list.length) {
        $list.html(`<div class="ton-empty">${tr(isChars ? 'noCharacters' : 'noRecent')}</div>`);
        return;
    }
    const current = String(c.characterId ?? '');
    $list.html(list.map(({ ch, i }) => `
        <button class="soraya-recent-item${String(i) === current ? ' active' : ''}" data-chid="${i}">
            <img src="${charImageUrl(ch)}" alt="">
            <div class="soraya-recent-body">
                <b>${esc(ch.name)}</b>
                <small>${esc(tagline(ch)) || '&nbsp;'}</small>
            </div>
            <span class="soraya-recent-date">${relativeDate(ch.date_last_chat)}</span>
        </button>`).join(''));
}

function renderChatHead() {
    const $head = $('#ton-mchat-head');
    if (!$head.length) return;
    const c = ctx();
    const ch = c.characters?.[c.characterId];
    $head.find('.ton-mname').text(String(c.name2 || ch?.name || '').trim());
    $head.find('.ton-mavatar').attr('src', ch ? charImageUrl(ch) : 'img/ai4.png');
    $head.find('.ton-msub span').text(String(c.name1 || tr('userFallback')));
}

// The AI Response PRO extension owns the state; this only mirrors its button.
function renderInputTools() {
    const $tools = $('#ton-inputtools');
    if (!$tools.length) return;
    const c = ctx();
    $tools.find('[data-action="persona-sheet"] .ton-itool-avatar').attr('src', getUserAvatarUrl());
    $tools.find('[data-action="persona-sheet"] .ton-itool-label').text(String(c.name1 || tr('userFallback')));

    const arp = document.getElementById('arp-open');
    const $arp = $tools.find('[data-action="arp"]');
    if (!arp) { $arp.hide(); return; }
    const title = arp.getAttribute('title') || '';
    const active = title.match(/^سبک پاسخ:\s*(.+)$/);
    $arp.show()
        .toggleClass('on', arp.classList.contains('arp-active'))
        .find('.ton-itool-label').text(active ? active[1].trim() : tr('arpDefault'));
}

function setQuickReplyVisible(visible) {
    document.body.classList.toggle('ton-qr-hidden', !visible);
    const button = document.querySelector('#ton-inputtools [data-action="quick-reply"]');
    if (!button) return;
    const label = tr(visible ? 'quickReplyHide' : 'quickReplyShow');
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
    button.setAttribute('aria-pressed', String(visible));
}

// The extension inserts its button after this theme loads, so watch for it once.
function watchArpButton() {
    const form = document.getElementById('send_form');
    if (!form) return;
    let seen = false;
    const check = () => {
        const arp = document.getElementById('arp-open');
        if (Boolean(arp) === seen) return;
        seen = Boolean(arp);
        if (arp) {
            new MutationObserver(() => renderInputTools())
                .observe(arp, { attributes: true, attributeFilter: ['class', 'title'] });
        }
        renderInputTools();
    };
    new MutationObserver(check).observe(form, { childList: true, subtree: true });
    check();
}

function closePersonaSheet() {
    document.getElementById('ton-psheet')?.remove();
}

async function openPersonaSheet() {
    closePersonaSheet();
    const c = ctx();
    let avatars = [];
    try { avatars = await personas.getUserAvatars(false); } catch { avatars = []; }
    if (!Array.isArray(avatars)) avatars = [];
    const names = c.powerUserSettings?.personas || {};
    const active = personas.user_avatar;
    const rows = avatars.map(avatar => `
        <button type="button" class="ton-psheet-item${avatar === active ? ' active' : ''}" data-avatar="${esc(avatar)}">
            <img src="User Avatars/${encodeURIComponent(avatar)}" alt="">
            <span>${esc(names[avatar] || String(avatar).replace(/\.[^.]+$/, ''))}</span>
            <i class="fa-solid fa-check"></i>
        </button>`).join('');
    const sheet = document.createElement('div');
    sheet.id = 'ton-psheet';
    sheet.innerHTML = `
        <div class="ton-psheet-backdrop" data-action="persona-close"></div>
        <div class="ton-psheet-panel" role="dialog" aria-modal="true" dir="${DIR}" lang="${LANG}">
            <div class="ton-psheet-grab"></div>
            <h3>${tr('personaSheetTitle')}</h3>
            <div class="ton-psheet-list">${rows || `<div class="ton-empty">${tr('noPersonas')}</div>`}</div>
            <button type="button" class="ton-psheet-manage" data-action="persona-manage"><i class="fa-solid fa-gear"></i> ${tr('personaManage')}</button>
        </div>`;
    document.body.append(sheet);
}

function openStore() {
    const store = storeApi();
    if (!store || (typeof store.isEnabled === 'function' && !store.isEnabled())) { toastr.info(tr('storeOff')); return; }
    store.open();
}

function hasActiveChat() {
    const c = ctx();
    return c.characterId !== undefined && c.characterId !== null || !!c.groupId;
}

function setView(view) {
    if (view === 'chat' && !hasActiveChat()) {
        toastr.info(tr('pickCharacter'));
        view = 'explore';
    }
    if (view === 'chat' && state.view !== 'chat') state.prevView = state.view;
    state.view = view;
    const content = view !== 'chat';
    document.body.classList.toggle('ton-view-chat', view === 'chat');
    document.body.classList.toggle('ton-view-explore', view === 'explore');
    document.body.classList.toggle('ton-view-recent', view === 'recent');
    document.body.classList.toggle('ton-view-profile', view === 'profile');
    document.body.classList.toggle('ton-view-settings', view === 'settings');
    document.body.classList.toggle('ton-content', content);
    if (view === 'explore') renderExplore();
    if (view === 'recent') renderRecentList();
    if (view === 'profile') renderProfilePage();
    if (view === 'settings') renderSettingsPage();
    renderChatSide();
    renderChatHead();
    renderInputTools();
    syncActive();
}

function openDrawers() {
    return $('#top-settings-holder .drawer-content.openDrawer').not('.pinnedOpen');
}

function closeAllDrawers() {
    openDrawers().each(function () {
        $(this).closest('.drawer').children('.drawer-toggle').trigger('click');
    });
}

function toggleDrawer(key) {
    const $drawer = $(DRAWERS[key]);
    if (!$drawer.length) return;
    $drawer.children('.drawer-toggle').trigger('click');
    setTimeout(syncActive, 50);
}

function syncActive() {
    $('#ton-side .ton-nav, #ton-side .ton-profile').removeClass('active');
    let activeDrawer = null;
    for (const [key, sel] of Object.entries(DRAWERS)) {
        if ($(sel).find('> .drawer-content, .drawer-content').first().hasClass('openDrawer')) { activeDrawer = key; break; }
    }
    const $drawerNav = activeDrawer ? $(`#ton-side [data-nav="${activeDrawer}"]`) : $();
    if ($drawerNav.length) { $drawerNav.addClass('active'); return; }
    if (state.view === 'profile') { $('#ton-side .ton-profile').addClass('active'); }
    else { $(`#ton-side .ton-nav[data-nav="${state.view}"]`).addClass('active'); }
}

function openCharacter(chid) {
    const c = ctx();
    closeAllDrawers();
    if (String(c.characterId) === String(chid)) { setView('chat'); return; }
    c.selectCharacterById(Number(chid));
    // CHAT_CHANGED switches to chat view once loaded.
}

function createCharacter() {
    const $panel = $('#rightNavHolder .drawer-content');
    if (!$panel.hasClass('openDrawer')) toggleDrawer('characters');
    setTimeout(() => $('#rm_button_create').trigger('click'), 150);
}

function bindEvents() {
    $(document).on('click', '#ton-side [data-nav]', function () {
        const nav = String($(this).data('nav'));
        if (['explore', 'chat', 'recent', 'profile', 'settings'].includes(nav)) {
            closeAllDrawers();
            setView(nav);
            return;
        }
        toggleDrawer(nav);
    });

    $(document).on('click', (e) => {
        if (window.matchMedia('(max-width: 700px)').matches && !$(e.target).closest('#ton-side').length) {
            $('#ton-side .ton-settings').attr('data-open', 'false');
        }
    });

    // Phone bottom bar: the centre button creates a character.
    $(document).on('click', '#ton-side .ton-fab', () => { closeAllDrawers(); createCharacter(); });

    // Chats screen (phones): tabs and search.
    $(document).on('click', '#soraya-recent .ton-mtab', function () {
        state.chatsTab = String($(this).data('mtab')) === 'chars' ? 'chars' : 'chats';
        renderRecentList();
    });
    $(document).on('click', '#soraya-recent [data-action="chat-search"]', () => {
        const $box = $('#soraya-recent .ton-msearch');
        const show = Boolean($box.prop('hidden'));
        $box.prop('hidden', !show);
        if (show) { $box.find('input').trigger('focus'); return; }
        state.chatSearch = '';
        $box.find('input').val('');
        renderRecentList();
    });
    $(document).on('input', '#soraya-recent .ton-msearch input', function () {
        state.chatSearch = this.value;
        renderRecentList();
    });

    // Chat header (phones).
    $(document).on('click', '#ton-mchat-head [data-action="back"]', () => {
        closeAllDrawers();
        setView(state.prevView || 'recent');
    });
    $(document).on('click', '#ton-mchat-head [data-action="char-panel"]', () => {
        document.getElementById('ton-cp-toggle')?.click();
    });

    // Message box tools (phones).
    $(document).on('click', '#ton-inputtools [data-action="persona-sheet"]', () => { openPersonaSheet(); });
    $(document).on('click', '#ton-inputtools [data-action="arp"]', () => { document.getElementById('arp-open')?.click(); });
    $(document).on('click', '#ton-inputtools [data-action="quick-reply"]', () => {
        const visible = document.body.classList.contains('ton-qr-hidden');
        setQuickReplyVisible(visible);
        try { localStorage.setItem('ton_quick_reply_hidden', visible ? '0' : '1'); } catch { }
    });
    $(document).on('click', '#ton-psheet [data-action="persona-close"]', closePersonaSheet);
    $(document).on('click', '#ton-psheet [data-action="persona-manage"]', () => {
        closePersonaSheet();
        closeAllDrawers();
        toggleDrawer('personas');
    });
    $(document).on('click', '#ton-psheet .ton-psheet-item', async function () {
        const avatar = String($(this).attr('data-avatar') || '');
        closePersonaSheet();
        if (!avatar || avatar === personas.user_avatar) return;
        try { await personas.setUserAvatar(avatar); } catch (error) { console.warn('Soraya: persona switch failed', error); }
        renderInputTools();
        renderChatHead();
    });

    // Bilingual chat: toggle + display-language picker inside the chat box menu.
    $(document).on('click', '#option_ton_bilingual', (e) => { e.preventDefault(); toggleBilingual(); });
    $(document).on('click', '#option_ton_bilingual_lang', (e) => { e.preventDefault(); openBilingualLangSheet(); });
    $(document).on('click', '#option_ton_bilingual_translate', (e) => { e.preventDefault(); translateCurrentChat(); });
    $(document).on('click', '#ton-bsheet [data-action="blang-close"]', closeBilingualLangSheet);
    $(document).on('click', '#ton-bsheet .ton-psheet-item', function () {
        const code = String($(this).attr('data-blang') || '');
        closeBilingualLangSheet();
        setBilingualLang(code);
    });
    $(document).on('click', '#options_button', () => setTimeout(updateBilingualMenu, 0));

    // Profile hub (phones): settings, current chat, store, personas, worlds.
    $(document).on('click', '#ton-profile .ton-pgear', () => { closeAllDrawers(); setView('settings'); });
    $(document).on('click', '#ton-profile .ton-phub-btn', function () {
        const action = String($(this).data('action'));
        closeAllDrawers();
        if (action === 'store') { openStore(); return; }
        if (action === 'drawer') { toggleDrawer(String($(this).data('key'))); return; }
        setView('chat');
    });

    // Explore sort (phones): last chat <-> name.
    $(document).on('click', '#ton-explore .ton-sort', () => {
        state.exploreSort = state.exploreSort === 'name' ? 'recent' : 'name';
        renderRecentCharacters();
    });

    $(document).on('click keydown', '#ton-explore .ton-card, #ton-profile .ton-card', function (e) {
        if (e.type === 'keydown' && (e.key !== 'Enter' || e.target !== this)) return;
        if ($(this).data('action') === 'create') return createCharacter();
        if (this.hasAttribute('data-store-id')) return importStoreCard(this);
        if (this.hasAttribute('data-world')) return openWorld(this.getAttribute('data-world'));
        if (this.hasAttribute('data-chid')) openCharacter(this.getAttribute('data-chid'));
    });
    $(document).on('click', '#ton-explore [data-action="store-refresh"]', async (event) => {
        event.stopPropagation();
        const store = storeApi();
        if (!store) return;
        try {
            if (typeof store.refreshCatalog === 'function') await store.refreshCatalog();
            else if (typeof store.loadCatalog === 'function') await store.loadCatalog(undefined, { force: true });
        } catch (error) {
            console.warn('Soraya: store refresh failed', error);
        }
        renderExplore();
    });
    $(document).on('click', '#ton-explore [data-action="store-manage"]', () => openStore());
    $(document).on('click', '#ton-explore [data-action="worlds-manage"]', () => { closeAllDrawers(); toggleDrawer('worlds'); });
    $(document).on('click', '#ton-explore [data-action="world-cover"]', function (event) {
        event.stopPropagation();
        pickWorldCover(this.getAttribute('data-world'));
    });
    $(document).on('click', '#ton-explore [data-action="world-cover-remove"]', function (event) {
        event.stopPropagation();
        setWorldCover(this.getAttribute('data-world'), '');
        renderWorlds();
    });
    $(document).on('click', '#ton-explore .ton-hero-btn', function () { openCharacter($(this).attr('data-chid')); });
    $(document).on('click', '#ton-side .ton-chat-item', function () { openCharacter($(this).data('chid')); });
    $(document).on('click', '#soraya-recent .soraya-recent-item', function () { openCharacter($(this).data('chid')); });
    $(document).on('click', '#ton-charpanel [data-action]', function () {
        const a = $(this).data('action');
        if (a === 'edit-char') {
            const $panel = $('#rightNavHolder .drawer-content');
            if (!$panel.hasClass('openDrawer')) toggleDrawer('characters');
        } else if (a === 'new-chat') {
            $('#option_start_new_chat').trigger('click');
        } else if (a === 'history') {
            $('#option_select_chat').trigger('click');
        } else if (a === 'fav') {
            toggleFav();
        }
    });
    $(document).on('click', '#ton-cp-toggle', () => {
        localStorage.setItem('ton_cp_hidden', document.body.classList.contains('ton-cp-hidden') ? '0' : '1');
        applyPanelPref();
    });
    $(document).on('click', '#ton-cp-backdrop', () => {
        localStorage.setItem('ton_cp_hidden', '1');
        applyPanelPref();
    });
    $(document).on('click', '#ton-profile .ton-ptab', function () {
        state.profileTab = String($(this).data('ptab'));
        renderProfilePage();
    });
    $(document).on('click', '#ton-settings .ton-set-row', function () {
        const type = String($(this).data('act-type'));
        const key = String($(this).data('act-key'));
        if (type === 'view') { setView(key); }
        else if (type === 'logout') { const $b = $('#logout_button'); if ($b.length) $b.trigger('click'); }
        else if (type === 'drawer') { closeAllDrawers(); toggleDrawer(key); }
    });
    $(document).on('click', '#chat .ton-pcopy', async function (e) {
        e.stopPropagation();
        const p = this.closest('p');
        const clone = p.cloneNode(true);
        clone.querySelectorAll('.ton-ptools').forEach(t => t.remove());
        try {
            await navigator.clipboard.writeText(clone.textContent.trim());
            toastr.success(tr('copied'), '', { timeOut: 1200 });
        } catch {
            toastr.error(tr('copyFail'));
        }
    });
    $(document).on('click', '#chat .ton-firstbar [data-ton-first]', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (this.disabled) return;
        const action = $(this).data('tonFirst');
        if (action === 'edit') editFirstMessage();
        else if (action === 'scenario') createScenario();
    });
    $(document).on('click', '#ton-actions [data-action]', function (e) {
        e.preventDefault();
        if (this.disabled || isGenerating() || state.replying) return;
        const a = $(this).data('action');
        if (a === 'regen') { expectReply(); rerollLastMessage(); }
        else if (a === 'continue') { expectReply(); continueLastMessage(); }
    });
    $(document).on('click', '#send_but', () => expectReply());
    $(document).on('keydown', '#send_textarea', function (e) {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && this.value.trim()) expectReply();
    });
    $(document).on('click', '#ton-explore .ton-chip', function () {
        state.filter = String($(this).data('filter'));
        renderChips(); renderRecentCharacters();
    });
    $(document).on('input', '#ton-explore .ton-search input', function () {
        state.search = this.value;
        renderSuggested();
        renderRecentCharacters();
        renderWorlds();
    });

    document.addEventListener('soraya-store-change', () => {
        bindStore();
        if (state.view === 'explore') renderExplore();
        else if (state.view === 'profile') renderProfilePage();
    });

    const { eventSource, eventTypes } = ctx();
    eventSource.on(eventTypes.CHAT_CHANGED, () => {
        if (!isGenerating()) clearReply();
        if (hasActiveChat() && state.pendingInit !== true) setView('chat');
        else if (state.view === 'explore') renderExplore();
        renderProfile();
        renderChatHead();
        renderInputTools();
        setTimeout(scheduleDecorate, 200);
    });
    for (const ev of [eventTypes.CHARACTER_EDITED, eventTypes.CHARACTER_DELETED, eventTypes.CHARACTER_RENAMED, eventTypes.CHARACTER_PAGE_LOADED]) {
        if (ev) eventSource.on(ev, () => { if (state.view === 'explore') renderExplore(); else if (state.view === 'profile') renderProfilePage(); });
    }
    if (eventTypes.WORLDINFO_UPDATED) {
        eventSource.on(eventTypes.WORLDINFO_UPDATED, () => {
            worldInfoCache.clear();
            if (state.view === 'explore') renderWorlds();
        });
    }
    for (const ev of ['MESSAGE_RECEIVED', 'MESSAGE_SENT', 'MESSAGE_DELETED', 'MESSAGE_SWIPED', 'GENERATION_STARTED', 'GENERATION_ENDED', 'GENERATION_STOPPED', 'CHARACTER_MESSAGE_RENDERED', 'USER_MESSAGE_RENDERED']) {
        if (!eventTypes[ev]) continue;
        eventSource.on(eventTypes[ev], (type, _params, dryRun) => {
            if (ev === 'GENERATION_STARTED' && !dryRun && REPLY_TYPES.has(type)) {
                state.replying = true;
                state.replyLive = true;
                state.replyToken++;
                updateActions();
                watchReply();
            }
            if (ev === 'GENERATION_ENDED' || ev === 'GENERATION_STOPPED') clearReply();
            setTimeout(() => {
                updateActions();
                $('#ton-charpanel [data-stat="msgs"]').text((ctx().chat || []).filter(m => !m.is_system).length);
            }, 50);
        });
    }
    for (const ev of ['GENERATION_ENDED', 'MESSAGE_RECEIVED']) {
        if (eventTypes[ev]) eventSource.on(eventTypes[ev], () => setTimeout(renderChatList, 300));
    }
    const refreshPersona = () => { renderProfile(); renderInputTools(); renderChatHead(); };
    if (eventTypes.PERSONA_CHANGED) eventSource.on(eventTypes.PERSONA_CHANGED, refreshPersona);
    eventSource.on(eventTypes.SETTINGS_UPDATED, refreshPersona);
    eventSource.on(eventTypes.SETTINGS_UPDATED, updateBilingualMenu);

    // Keep sidebar highlight in sync when drawers open/close by other means.
    const obs = new MutationObserver(() => syncActive());
    document.querySelectorAll('#top-settings-holder .drawer-content').forEach(el => obs.observe(el, { attributes: true, attributeFilter: ['class'] }));
}

// ===== Character Appearance — persistent look for image generation =====
// Adds an "Appearance" section to SillyTavern's character editor. Values are stored
// exactly where the built-in Image Generation extension looks for them:
//   live session: extension_settings.sd.character_prompts[key] (+ character_negative_prompts)
//   character card: data.extensions.sd_character_prompt = { positive, negative }
// so every image generated of that character (portrait, in-chat, /imagine, swipes)
// automatically gets the same look.

function appearanceSectionHtml() {
    return `
    <div id="soraya-appearance-div">
        <h4 class="flex-container alignItemsBaseline">
            <span>${tr('appearanceTitle')}</span>
            <i class="editor_maximize fa-solid fa-maximize right_menu_button" data-for="soraya_sd_appearance" title="Expand the editor"></i>
        </h4>
        <textarea id="soraya_sd_appearance" class="text_pole" rows="3" autocomplete="off" placeholder="${esc(tr('appearancePh'))}"></textarea>
        <h4 class="flex-container alignItemsBaseline">
            <span>${tr('negativeTitle')}</span>
            <i class="editor_maximize fa-solid fa-maximize right_menu_button" data-for="soraya_sd_negative" title="Expand the editor"></i>
        </h4>
        <textarea id="soraya_sd_negative" class="text_pole" rows="2" autocomplete="off" placeholder="${esc(tr('negativePh'))}"></textarea>
    </div>`;
}

const appearanceState = { createBuffer: { positive: '', negative: '' }, pendingCreate: false, pendingCardWrite: null };

function sdSettings() {
    const es = ctx().extensionSettings;
    if (!es.sd) es.sd = {};
    if (es.sd.character_prompts === undefined) es.sd.character_prompts = {};
    if (es.sd.character_negative_prompts === undefined) es.sd.character_negative_prompts = {};
    return es.sd;
}

function editorChid() {
    const fromForm = Number($('.open_alternate_greetings').data('chid'));
    if (Number.isInteger(fromForm) && fromForm >= 0) return fromForm;
    const c = ctx();
    return c.characterId ?? null;
}

function charKey(chid) {
    const ch = ctx().characters[chid];
    return ch?.avatar ? String(ch.avatar).replace(/\.[^/.]+$/, '') : '';
}

function refreshAppearanceFields() {
    const $pos = $('#soraya_sd_appearance');
    const $neg = $('#soraya_sd_negative');
    if (!$pos.length) return;
    if ($('#form_create').attr('actiontype') === 'createcharacter') {
        $pos.val(appearanceState.createBuffer.positive);
        $neg.val(appearanceState.createBuffer.negative);
        return;
    }
    const chid = editorChid();
    const ch = ctx().characters[chid];
    if (!ch) { $pos.val(''); $neg.val(''); return; }
    const sd = sdSettings();
    const key = charKey(chid);
    const shared = ch.data?.extensions?.sd_character_prompt;
    let positive = key ? (sd.character_prompts[key] || '') : '';
    let negative = key ? (sd.character_negative_prompts[key] || '') : '';
    if (!positive && typeof shared?.positive === 'string') positive = shared.positive;
    if (!negative && typeof shared?.negative === 'string') negative = shared.negative;
    $pos.val(positive);
    $neg.val(negative);
}

// Keep typed values in the create buffer while the editor is open (mirrors create_save).
function onAppearanceInput() {
    if ($('#form_create').attr('actiontype') === 'createcharacter') {
        appearanceState.createBuffer.positive = String($('#soraya_sd_appearance').val());
        appearanceState.createBuffer.negative = String($('#soraya_sd_negative').val());
    }
}

async function saveAppearance(chid, positive, negative) {
    const sd = sdSettings();
    const key = charKey(chid);
    if (!key) return;
    positive = positive.trim();
    negative = negative.trim();
    if (positive) sd.character_prompts[key] = positive; else delete sd.character_prompts[key];
    if (negative) sd.character_negative_prompts[key] = negative; else delete sd.character_negative_prompts[key];
    ctx().saveSettingsDebounced();
    await writeAppearanceToCard(chid, positive, negative);
}

// The card write must happen AFTER SillyTavern's own form save, otherwise the /edit
// request (which rewrites the whole card from the form's json_data) clobbers it.
async function writeAppearanceToCard(chid, positive, negative) {
    try {
        // Persist on the character card (same field the Image Generation extension shares).
        await writeExtensionField(chid, 'sd_character_prompt', (positive || negative) ? { positive, negative } : UNSET_VALUE);
    } catch (e) {
        console.warn('Soraya: failed to write sd_character_prompt to card', e);
    }
}

const PERSONA_FIELDS = [
    { key: 'personality', labelKey: 'pfPersonality', rows: 8, placeholderKey: 'pfPersonalityPh' },
    { key: 'past', labelKey: 'pfPast', rows: 4, placeholderKey: 'pfPastPh' },
    { key: 'age', labelKey: 'pfAge', rows: 1, placeholderKey: 'pfAgePh' },
    { key: 'interests', labelKey: 'pfInterests', rows: 3, placeholderKey: 'pfInterestsPh' },
];

function personaFieldsHtml() {
    const fields = PERSONA_FIELDS.map(field => `
        <h4 class="soraya-persona-label">${tr(field.labelKey)}</h4>
        <textarea class="text_pole textarea_compact soraya-persona-field" data-field="${field.key}" rows="${field.rows}" placeholder="${esc(tr(field.placeholderKey))}"></textarea>
    `).join('');
    return `<div id="soraya-persona-fields">${fields}</div>`;
}

// Prompt prefixes stay Persian. The persona text is what the model reads, and it must not
// be rewritten just because the interface language changed.
function composePersona(profile) {
    return PERSONA_FIELDS
        .map(field => {
            const value = String(profile[field.key] || '').trim();
            return value ? `${COPY.fa[field.labelKey]}: ${value}` : '';
        })
        .filter(Boolean)
        .join('\n\n');
}

let personaWriteLock = false;

function loadPersonaFields() {
    if (personaWriteLock || !$('#soraya-persona-fields').length) return;
    const id = personas.user_avatar;
    const stored = ctx().powerUserSettings?.persona_descriptions?.[id];
    const profile = stored?.soraya_profile || {
        personality: stored?.description || '',
        past: '',
        age: '',
        interests: '',
    };
    $('#soraya-persona-fields .soraya-persona-field').each(function () {
        this.value = profile[this.dataset.field] || '';
    });
}

function onPersonaFieldInput() {
    const id = personas.user_avatar;
    if (!id) return;
    const profile = {};
    $('#soraya-persona-fields .soraya-persona-field').each(function () {
        profile[this.dataset.field] = String(this.value || '').trim();
    });
    const descriptions = ctx().powerUserSettings.persona_descriptions;
    if (!descriptions[id]) descriptions[id] = {};
    if (Object.values(profile).some(Boolean)) descriptions[id].soraya_profile = profile;
    else delete descriptions[id].soraya_profile;
    const text = composePersona(profile);
    const $description = $('#persona_description');
    if ($description.val() === text) return;
    personaWriteLock = true;
    $description.val(text).trigger('input');
    personaWriteLock = false;
}

function initPersonaFields() {
    const $description = $('#persona_description');
    if (!$description.length || $('#soraya-persona-fields').length) {
        loadPersonaFields();
        return;
    }
    $description.prev('h4').addClass('soraya-hide-persona-desc');
    $description.addClass('soraya-hide-persona-desc');
    $description.before(personaFieldsHtml());
    $(document).on('input', '#soraya-persona-fields .soraya-persona-field', onPersonaFieldInput);
    const { eventSource, eventTypes } = ctx();
    if (eventTypes.PERSONA_CHANGED) eventSource.on(eventTypes.PERSONA_CHANGED, () => setTimeout(loadPersonaFields, 0));
    loadPersonaFields();
}

function initCharacterAppearance() {
    $('#personality_div').after(appearanceSectionHtml());

    $(document).on('input', '#soraya_sd_appearance, #soraya_sd_negative', onAppearanceInput);
    const { eventSource, eventTypes } = ctx();

    // Save together with the normal character form save.
    $('#form_create').on('submit', () => {
        const positive = String($('#soraya_sd_appearance').val() || '');
        const negative = String($('#soraya_sd_negative').val() || '');
        if ($('#form_create').attr('actiontype') === 'createcharacter') {
            appearanceState.pendingCreate = true; // applied once the new character is selected
            appearanceState.createBuffer = {
                positive, negative,
                name: String($('#character_name_pole').val() || '').trim(),
            };
        } else {
            const chid = editorChid();
            if (chid !== null) {
                // Live settings are safe to set now; the card write waits for the
                // form save to finish (CHARACTER_EDITED), see above.
                const sd = sdSettings();
                const key = charKey(chid);
                if (key) {
                    if (positive.trim()) sd.character_prompts[key] = positive.trim(); else delete sd.character_prompts[key];
                    if (negative.trim()) sd.character_negative_prompts[key] = negative.trim(); else delete sd.character_negative_prompts[key];
                    ctx().saveSettingsDebounced();
                }
                appearanceState.pendingCardWrite = { chid, positive, negative };
            }
        }
    });

    // SillyTavern finished saving the character form -> safe to write the card field.
    if (eventTypes.CHARACTER_EDITED) {
        eventSource.on(eventTypes.CHARACTER_EDITED, () => {
            const job = appearanceState.pendingCardWrite;
            if (!job) return;
            appearanceState.pendingCardWrite = null;
            writeAppearanceToCard(job.chid, job.positive, job.negative);
        });
    }

    // Refresh fields whenever the editor is (re)populated.
    if (eventTypes.CHARACTER_EDITOR_OPENED) {
        eventSource.on(eventTypes.CHARACTER_EDITOR_OPENED, () => setTimeout(refreshAppearanceFields, 50));
    }
    $(document).on('click', '#rm_button_create', () => setTimeout(refreshAppearanceFields, 150));
    // Fallback for editors opened without the event (attribute flips when the form is populated).
    const form = document.getElementById('form_create');
    if (form) new MutationObserver(() => setTimeout(refreshAppearanceFields, 20)).observe(form, { attributes: true, attributeFilter: ['actiontype'] });

    // After creating a new character ST selects it -> write the appearance onto it.
    if (eventTypes.CHAT_CHANGED) {
        eventSource.on(eventTypes.CHAT_CHANGED, () => {
            if (!appearanceState.pendingCreate) return;
            const c = ctx();
            if (c.characterId === undefined || c.characterId === null) return;
            // Only apply to the character that was just created (same name).
            const created = c.characters[c.characterId];
            if (created && appearanceState.createBuffer.name && created.name !== appearanceState.createBuffer.name) return;
            appearanceState.pendingCreate = false;
            const { positive, negative } = appearanceState.createBuffer;
            saveAppearance(c.characterId, positive, negative);
            appearanceState.createBuffer = { positive: '', negative: '', name: '' };
        });
    }
    if (!eventTypes.CHARACTER_EDITED) {
        // Fallback for older versions without the event: write shortly after submit.
        $('#form_create').on('submit', () => {
            const job = appearanceState.pendingCardWrite;
            if (job) setTimeout(() => {
                if (appearanceState.pendingCardWrite === job) {
                    appearanceState.pendingCardWrite = null;
                    writeAppearanceToCard(job.chid, job.positive, job.negative);
                }
            }, 3000);
        });
    }

    refreshAppearanceFields();
}

const TAG_BOOK = 'Nora-tags';

function memoryPrefix(text) {
    const body = String(text || '').trim();
    const head = 'نورا این را به یاد دارد و در جواب لازم نیست تعریفش کند:\n';
    return body.startsWith('نورا این را به یاد دارد') ? body : head + body;
}

async function saveTaggedMemory(tag, text) {
    const { loadWorldInfo, createWorldInfoEntry, saveWorldInfo } = await import('/scripts/world-info.js');
    const name = tag.trim();
    const body = String(text || '').trim();
    if (!name || !body) {
        toastr.warning(tr('memoryNeedBoth'));
        return '';
    }
    const data = await loadWorldInfo(TAG_BOOK);
    if (!data || !data.entries) {
        toastr.error(tr('memoryBookMissing'));
        return '';
    }
    const existing = Object.values(data.entries).find(entry => entry.comment === name || (entry.key || []).includes(name));
    if (existing) {
        existing.content = memoryPrefix(body);
        existing.disable = false;
        existing.constant = false;
        existing.matchWholeWords = false;
        if (!existing.key.includes(name)) existing.key.unshift(name);
        await saveWorldInfo(TAG_BOOK, data, true);
        toastr.success(tr('memoryUpdated', { name }));
        return '';
    }
    const entry = createWorldInfoEntry(TAG_BOOK, data);
    if (!entry) {
        toastr.error(tr('memoryCreateFail'));
        return '';
    }
    entry.key = [name];
    entry.comment = name;
    entry.content = memoryPrefix(body);
    entry.constant = false;
    entry.selective = false;
    entry.matchWholeWords = false;
    entry.caseSensitive = false;
    entry.position = 4;
    entry.depth = 2;
    entry.role = 0;
    entry.sticky = 2;
    entry.preventRecursion = true;
    entry.excludeRecursion = true;
    entry.addMemo = true;
    entry.probability = 100;
    entry.useProbability = true;
    await saveWorldInfo(TAG_BOOK, data, true);
    toastr.success(tr('memorySaved', { name }));
    return '';
}

function registerMemoryCommands() {
    const { SlashCommandParser, SlashCommand, SlashCommandNamedArgument, ARGUMENT_TYPE } = ctx();
    if (SlashCommandParser.commands?.['یاد']) return;
    SlashCommandParser.addCommandObject(SlashCommand.fromProps({
        name: 'یاد',
        aliases: ['remember', 'yad'],
        callback: (args, content) => saveTaggedMemory(String(args.tag || ''), content),
        namedArgumentList: [
            SlashCommandNamedArgument.fromProps({
                name: 'tag',
                description: tr('tagArg'),
                typeList: [ARGUMENT_TYPE.STRING],
                isRequired: true,
            }),
        ],
        helpString: tr('rememberHelp'),
    }));
    SlashCommandParser.addCommandObject(SlashCommand.fromProps({
        name: 'یادها',
        aliases: ['memories', 'yadha'],
        callback: async () => {
            const { loadWorldInfo } = await import('/scripts/world-info.js');
            const data = await loadWorldInfo(TAG_BOOK);
            const tags = Object.values(data?.entries || {})
                .filter(entry => !entry.disable)
                .map(entry => entry.comment || (entry.key || [])[0])
                .filter(Boolean);
            const text = tags.length ? tags.join(tr('listSep')) : tr('memoryNoTags');
            toastr.info(text, tr('memoryTagsTitle'));
            return '';
        },
        helpString: tr('memoriesHelp'),
    }));
}

jQuery(() => {
    document.body.classList.add('ton-layout');
    detectDir();
    $('body').append(sidebarHtml()).append(exploreHtml()).append(profileHtml()).append(settingsHtml()).append(charPanelHtml()).append(chatHeadHtml());
    $('#form_sheld').before(actionsHtml());
    $('#send_form #nonQRFormItems').after(inputToolsHtml());
    initAsteriskButton();
    initBilingualMenu();
    try { setQuickReplyVisible(localStorage.getItem('ton_quick_reply_hidden') !== '1'); } catch { setQuickReplyVisible(true); }
    applyPanelPref();
    initSwipeGuard();
    watchArpButton();
    const cpMq = window.matchMedia('(max-width: 1300px)');
    const onCpMq = () => applyPanelPref();
    if (cpMq.addEventListener) cpMq.addEventListener('change', onCpMq);
    else cpMq.addListener(onCpMq);
    initCharacterAppearance();
    initPersonaFields();
    new MutationObserver(scheduleDecorate).observe(document.getElementById('chat'), { childList: true, subtree: true });

    // Track open/closed state of the right nav drawer (#right-nav-panel .fillRight)
    // and mirror it on <body> as `ton-rightnav-open`, so CSS can shift the World
    // Info floating panel aside instead of overlapping it.
    const rightNavPanel = document.getElementById('right-nav-panel');
    if (rightNavPanel) {
        const syncRightNavOpen = () => {
            const open = rightNavPanel.classList.contains('openDrawer')
                && getComputedStyle(rightNavPanel).display !== 'none';
            document.body.classList.toggle('ton-rightnav-open', open);
        };
        new MutationObserver(syncRightNavOpen).observe(rightNavPanel, { attributes: true, attributeFilter: ['class', 'style'] });
        syncRightNavOpen();
    }

    bindEvents();
    state.pendingInit = true;
    setView('explore');
    renderProfile();
    ctx().eventSource.on(ctx().eventTypes.APP_READY, () => {
        state.pendingInit = false;
        setView('explore');
        renderProfile();
        registerMemoryCommands();
        initPersonaFields();
        initBilingualMenu();
        updateBilingualMenu();
    });
});
