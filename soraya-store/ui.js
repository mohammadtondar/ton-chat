/**
 * Soraya Store UI — framework-free, SillyTavern-agnostic.
 * index.js wires the callbacks; preview.html renders the same UI with mock data.
 */

const ICON = {
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 16l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M19.4 13.6a7.8 7.8 0 0 0 0-3.2l1.7-1.2-1.9-3.3-2 .8a7.9 7.9 0 0 0-2.7-1.6L14.1 3h-4.2l-.4 2.1a7.9 7.9 0 0 0-2.7 1.6l-2-.8L2.9 9.2l1.7 1.2a7.8 7.8 0 0 0 0 3.2l-1.7 1.2 1.9 3.3 2-.8a7.9 7.9 0 0 0 2.7 1.6l.4 2.1h4.2l.4-2.1a7.9 7.9 0 0 0 2.7-1.6l2 .8 1.9-3.3-1.7-1.2Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 4.5V10h-5.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v10m0 0 4-4m-4 4-4-4M5 18.5h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    dots: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18" cy="12" r="1.6" fill="currentColor"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 18.5h9.2a3.8 3.8 0 0 0 .5-7.57 5.6 5.6 0 0 0-10.8-1.3A3.9 3.9 0 0 0 7.5 18.5Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 10.6v4.2m0-4.2 1.8 1.8M12 14.8 10.2 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    upload: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V6m0 0 4 4m-4-4-4 4M5 18.5h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

const CONSTELLATION = `
<svg viewBox="0 0 48 48" aria-hidden="true">
    <g fill="none" stroke="currentColor" stroke-width=".8" opacity=".5">
        <path d="M9 30 18 20l9 6 9-12 6 8"/>
        <path d="M27 26l-2 10"/>
    </g>
    <g fill="currentColor">
        <circle cx="9" cy="30" r="1.6"/><circle cx="18" cy="20" r="2.3"/><circle cx="27" cy="26" r="1.4"/>
        <circle cx="36" cy="14" r="1.9"/><circle cx="42" cy="22" r="1.3"/><circle cx="25" cy="36" r="1.5"/>
    </g>
</svg>`;

const TEMPLATE = `
<div class="soraya-backdrop" data-close="1"></div>
<section class="soraya-panel" role="dialog" aria-modal="true" aria-labelledby="soraya-title">
    <div class="soraya-stars" aria-hidden="true"></div>
    <header class="soraya-header">
        <div class="soraya-brand">
            <span class="soraya-mark">${CONSTELLATION}</span>
            <div class="soraya-brand-text">
                <h1 id="soraya-title">صندوقچه ثریا</h1>
                <p>کاراکترها و جهان‌های برگزیده</p>
            </div>
        </div>
        <div class="soraya-tools">
            <label class="soraya-search">
                ${ICON.search}
                <input type="search" placeholder="جست‌وجو در صندوقچه" aria-label="جست‌وجو در صندوقچه" autocomplete="off">
            </label>
            <button type="button" class="soraya-icon-btn" data-action="refresh" title="بازخوانی" aria-label="بازخوانی">${ICON.refresh}</button>
            <button type="button" class="soraya-icon-btn" data-action="sync" title="همگام‌سازی چت‌ها" aria-label="همگام‌سازی چت‌ها">${ICON.cloud}</button>
            <button type="button" class="soraya-icon-btn" data-action="theme" title="تغییر تم" aria-label="تغییر تم">${ICON.moon}</button>
            <button type="button" class="soraya-icon-btn" data-action="settings" title="تنظیمات" aria-label="تنظیمات">${ICON.gear}</button>
            <button type="button" class="soraya-icon-btn soraya-close" data-action="close" title="بستن" aria-label="بستن">${ICON.close}</button>
        </div>
    </header>
    <nav class="soraya-tabs" role="tablist" aria-label="بخش‌های صندوقچه">
        <button type="button" role="tab" data-tab="characters" class="is-active" aria-selected="true">کاراکترها<span class="soraya-count"></span></button>
        <button type="button" role="tab" data-tab="worlds" aria-selected="false">جهان‌ها<span class="soraya-count"></span></button>
    </nav>
    <div class="soraya-body">
        <div class="soraya-grid" role="list"></div>
        <div class="soraya-state" data-state="loading" hidden>
            <span class="soraya-spinner" aria-hidden="true"></span>
            <p>در حال گشودن صندوقچه…</p>
        </div>
        <div class="soraya-state" data-state="empty" hidden>
            <p class="soraya-state-title">چیزی پیدا نشد</p>
            <p>عبارت جست‌وجو را کوتاه‌تر کن یا بخش دیگری را ببین.</p>
        </div>
        <div class="soraya-state" data-state="error" hidden>
            <p class="soraya-state-title">صندوقچه باز نشد</p>
            <p class="soraya-error-text"></p>
            <button type="button" class="soraya-btn soraya-btn-ghost" data-action="retry">تلاش دوباره</button>
        </div>
    </div>
    <footer class="soraya-footer">
        <span class="soraya-status">آماده</span>
        <span class="soraya-hint">برای افزودن، روی کارت بزن</span>
    </footer>
</section>
<div class="soraya-sheet" hidden>
    <div class="soraya-sheet-backdrop" data-sheet-close="1"></div>
    <div class="soraya-sheet-panel" role="dialog" aria-modal="true" aria-label="جزئیات"></div>
</div>
<div class="soraya-toasts" role="status" aria-live="polite"></div>
`;

/** Font Awesome names, used when the store renders as a page inside the Soraya theme. */
const FA = {
    close: 'fa-xmark',
    search: 'fa-magnifying-glass',
    gear: 'fa-gear',
    refresh: 'fa-rotate',
    cloud: 'fa-cloud-arrow-up',
    download: 'fa-download',
    upload: 'fa-upload',
    dots: 'fa-ellipsis',
};

/** Theme-native page: the same building blocks the Soraya theme uses for its Explore view. */
const PAGE_TEMPLATE = `
<section class="ton-hero ton-store-hero">
    <div class="ton-hero-text">
        <h1 id="soraya-title">صندوقچه ثریا</h1>
        <p>کاراکترها و جهان‌های برگزیده</p>
        <div class="ton-store-actions">
            <button type="button" class="ton-hero-btn" data-action="refresh"><i class="fa-solid fa-rotate"></i> <span>بازخوانی</span></button>
            <button type="button" class="ton-store-action" data-action="sync"><i class="fa-solid fa-cloud-arrow-up"></i> <span>همگام‌سازی چت‌ها</span></button>
            <button type="button" class="ton-store-action" data-action="settings"><i class="fa-solid fa-gear"></i> <span>تنظیمات</span></button>
            <button type="button" class="ton-store-action" data-action="close"><i class="fa-solid fa-arrow-right"></i> <span>بازگشت</span></button>
        </div>
    </div>
</section>
<section class="ton-toolbar">
    <div class="ton-chips soraya-tabs" role="tablist" aria-label="بخش‌های صندوقچه">
        <button type="button" role="tab" class="ton-chip is-active" data-tab="characters" aria-selected="true">کاراکترها<span class="soraya-count"></span></button>
        <button type="button" role="tab" class="ton-chip" data-tab="worlds" aria-selected="false">جهان‌ها<span class="soraya-count"></span></button>
    </div>
    <label class="ton-search soraya-search">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input type="search" placeholder="جست‌وجو در صندوقچه" aria-label="جست‌وجو در صندوقچه" autocomplete="off">
    </label>
</section>
<section class="ton-grid soraya-grid" role="list"></section>
<div class="soraya-state" data-state="loading" hidden>
    <span class="soraya-spinner" aria-hidden="true"></span>
    <p>در حال گشودن صندوقچه…</p>
</div>
<div class="soraya-state" data-state="empty" hidden>
    <p class="soraya-state-title">چیزی پیدا نشد</p>
    <p>عبارت جست‌وجو را کوتاه‌تر کن یا بخش دیگری را ببین.</p>
</div>
<div class="soraya-state" data-state="error" hidden>
    <p class="soraya-state-title">صندوقچه باز نشد</p>
    <p class="soraya-error-text"></p>
    <button type="button" class="ton-store-action" data-action="retry">تلاش دوباره</button>
</div>
<footer class="ton-store-foot">
    <span class="soraya-status">آماده</span>
    <span class="soraya-hint">برای افزودن، روی کارت بزن</span>
</footer>
<div class="soraya-sheet" hidden>
    <div class="soraya-sheet-backdrop" data-sheet-close="1"></div>
    <div class="soraya-sheet-panel" role="dialog" aria-modal="true" aria-label="جزئیات"></div>
</div>
<div class="soraya-toasts" role="status" aria-live="polite"></div>
`;

const CATALOG_CACHE_KEY = 'soraya_store_catalog_cache_v1';
const FETCH_TIMEOUT = 12000;

/** Last successful catalog, so the store still works with no connection. */
function readCatalogCache(url) {
    try {
        const raw = localStorage.getItem(CATALOG_CACHE_KEY);
        if (!raw) return null;
        const data = JSON.parse(raw);
        if (!data || data.url !== url || !data.catalog) return null;
        return data;
    } catch {
        return null;
    }
}

function writeCatalogCache(url, catalog, baseUrl) {
    try {
        localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify({ url, baseUrl, savedAt: Date.now(), catalog }));
    } catch {
        /* storage full or blocked: the store simply has no offline copy */
    }
}

function isNetworkError(error) {
    const message = error instanceof Error ? error.message : String(error ?? '');
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
    return message === 'offline' || /failed to fetch|networkerror|network error|load failed|aborted|timeout/i.test(message);
}

function friendlyError(error) {
    if (isNetworkError(error)) return 'اینترنت در دسترس نیست یا سرور پاسخ نمی‌دهد.';
    return (error instanceof Error ? error.message : String(error ?? '')) || 'خطای نامشخص';
}

async function fetchWithTimeout(url, init = {}, timeout = FETCH_TIMEOUT) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
        return await fetch(url, { ...init, signal: controller.signal });
    } finally {
        clearTimeout(timer);
    }
}

function normalizeText(value) {
    return String(value ?? '')
        .toLowerCase()
        .replace(/[يى]/g, 'ی')
        .replace(/ك/g, 'ک')
        .replace(/[\u064B-\u065F\u0670\u200c]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function formatBytes(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return '';
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function inferFormat(file) {
    const ext = String(file || '').split('.').pop().toLowerCase();
    return ext === 'charx' ? 'charx' : ext === 'json' ? 'json' : ext === 'yaml' || ext === 'yml' ? ext : 'png';
}

function normalizeItem(raw, kind) {
    const file = String(raw.file || '');
    return {
        kind,
        id: String(raw.id || file.split('/').pop().replace(/\.[^.]+$/, '') || ''),
        name: String(raw.name || raw.id || 'بی‌نام'),
        tagline: String(raw.tagline || ''),
        description: String(raw.description || ''),
        creator: String(raw.creator || ''),
        version: String(raw.version || ''),
        tags: Array.isArray(raw.tags) ? raw.tags.map(String).filter(Boolean) : [],
        file,
        format: String(raw.format || inferFormat(file)),
        thumbnail: raw.thumbnail ? String(raw.thumbnail) : file,
        bytes: Number(raw.bytes) || 0,
        sha256: String(raw.sha256 || ''),
    };
}

export function createStore(options = {}) {
    const opts = {
        theme: 'night',
        catalogUrl: '',
        cloudLocked: false,
        enabled: true,
        onImport: async () => {},
        onThemeChange: () => {},
        onSettingsSave: () => {},
        onEnabledChange: () => {},
        getMode: null,
        sync: null,
        ...options,
    };

    const state = {
        catalog: null,
        baseUrl: '',
        tab: 'characters',
        query: '',
        loading: false,
        error: null,
        offline: false,
        cachedAt: 0,
        busy: new Set(),
        lastFocus: null,
    };

    let root = null;
    let panel = null;
    let grid = null;
    let sheet = null;
    let sheetPanel = null;
    let toasts = null;
    let searchInput = null;
    let statusEl = null;
    let themeBtn = null;
    let builtMode = '';
    let searchTimer = null;
    let activeKeeper = null;
    const catalogListeners = new Set();

    const q = (selector) => root?.querySelector(selector);
    const qa = (selector) => Array.from(root?.querySelectorAll(selector) || []);

    /** Lets the Soraya theme mirror the catalog in its Explore page. */
    function notifyCatalog() {
        for (const listener of catalogListeners) {
            try {
                listener(state.catalog);
            } catch (error) {
                console.warn('[soraya-store] catalog listener failed', error);
            }
        }
    }

    /** "page" renders inside the Soraya theme; "modal" is the standalone full-screen panel. */
    function resolveMode() {
        return typeof opts.getMode === 'function' && opts.getMode() === 'page' ? 'page' : 'modal';
    }

    /** Class prefix for the current mode: the modal stylesheet owns `soraya-*`, the theme page owns `ton-store-*`. */
    function P() {
        return builtMode === 'page' ? 'ton-store' : 'soraya';
    }

    /** Moves a freshly built subtree out of the modal stylesheet's namespace. */
    function themeize(scope) {
        const nodes = [scope, ...scope.querySelectorAll('[class*="soraya-"]')];
        for (const node of nodes) {
            if (!(node instanceof HTMLElement)) continue;
            if (!node.className.includes('soraya-')) continue;
            node.className = node.className.replace(/\bsoraya-/g, 'ton-store-');
        }
    }

    function icon(name) {
        return builtMode === 'page' ? `<i class="fa-solid ${FA[name] || 'fa-circle'}"></i>` : ICON[name] || '';
    }

    function build(mode) {
        builtMode = mode;
        root = document.createElement(mode === 'page' ? 'main' : 'div');
        if (mode === 'page') {
            root.id = 'ton-store';
            root.className = 'ton-store';
            root.dir = 'rtl';
            root.lang = 'fa';
            root.innerHTML = PAGE_TEMPLATE;
            themeize(root);
        } else {
            root.className = 'soraya-app';
            root.dir = 'rtl';
            root.dataset.theme = opts.theme === 'dawn' ? 'dawn' : 'night';
            root.hidden = true;
            root.innerHTML = TEMPLATE;
        }

        const prefix = P();
        panel = root.querySelector(`.${prefix}-panel`);
        grid = root.querySelector(`.${prefix}-grid`);
        sheet = root.querySelector(`.${prefix}-sheet`);
        sheetPanel = root.querySelector(`.${prefix}-sheet-panel`);
        toasts = root.querySelector(`.${prefix}-toasts`);
        searchInput = root.querySelector(`.${prefix}-search input`);
        statusEl = root.querySelector(`.${prefix}-status`);
        themeBtn = root.querySelector('[data-action="theme"]');

        root.addEventListener('click', onRootClick);
        searchInput?.addEventListener('input', () => {
            clearTimeout(searchTimer);
            searchTimer = setTimeout(() => {
                state.query = searchInput.value;
                render();
            }, 120);
        });

        applyTheme(root.dataset.theme);
        // Cloud/edge configuration is host-owned: when the operator locks it,
        // the user gets no entry point to the settings or the cloud panel.
        if (opts.cloudLocked) {
            root.querySelectorAll('[data-action="settings"], [data-action="sync"]').forEach((el) => el.remove());
        }
        render();
    }

    function isOpen() {
        if (!root) return false;
        return builtMode === 'page'
            ? document.body.classList.contains('ton-store-open')
            : root.classList.contains('is-open');
    }

    function absolute(path) {
        try {
            return new URL(path, state.baseUrl || document.baseURI).href;
        } catch {
            return path;
        }
    }

    function items() {
        if (!state.catalog) return [];
        return state.tab === 'worlds' ? state.catalog.worlds : state.catalog.characters;
    }

    function filtered() {
        const query = normalizeText(state.query);
        if (!query) return items();
        const words = query.split(' ').filter(Boolean);
        return items().filter((item) => {
            const haystack = normalizeText([item.name, item.tagline, item.description, item.creator, ...item.tags].join(' '));
            return words.every((word) => haystack.includes(word));
        });
    }

    function setStatus(text) {
        if (statusEl) statusEl.textContent = text;
    }

    function toast(message, kind = 'info') {
        const el = document.createElement('div');
        el.className = `soraya-toast is-${kind}`;
        el.textContent = message;
        toasts.append(el);
        void el.offsetWidth;
        el.classList.add('is-in');
        setTimeout(() => {
            el.classList.remove('is-in');
            setTimeout(() => el.remove(), 240);
        }, kind === 'error' ? 5200 : 3200);
    }

    function toggleState(name, visible) {
        const el = q(`[data-state="${name}"]`);
        if (el) el.hidden = !visible;
    }

    function modalCardElement(item) {
        const card = document.createElement('article');
        card.className = 'soraya-card';
        card.dataset.id = item.id;
        card.dataset.kind = item.kind;
        card.setAttribute('role', 'listitem');
        if (state.busy.has(item.id)) card.classList.add('is-busy');

        const main = document.createElement('button');
        main.type = 'button';
        main.className = 'soraya-card-main';
        main.setAttribute('aria-label', `افزودن ${item.name}`);
        main.addEventListener('click', () => {
            Promise.resolve(opts.onImport(item)).catch((error) => console.error('[soraya-store]', error));
        });

        const cover = document.createElement('span');
        cover.className = 'soraya-cover';
        cover.dataset.initial = (item.name || '?').trim().charAt(0);

        const img = document.createElement('img');
        img.loading = 'lazy';
        img.decoding = 'async';
        img.alt = '';
        img.src = absolute(item.thumbnail);
        img.addEventListener('error', () => img.remove(), { once: true });
        cover.append(img);

        const meta = document.createElement('span');
        meta.className = 'soraya-card-meta';

        const name = document.createElement('strong');
        name.className = 'soraya-card-name';
        name.textContent = item.name;
        meta.append(name);

        if (item.tagline) {
            const tagline = document.createElement('em');
            tagline.className = 'soraya-card-tagline';
            tagline.textContent = item.tagline;
            meta.append(tagline);
        }

        if (item.tags.length) {
            const tags = document.createElement('span');
            tags.className = 'soraya-tags';
            item.tags.slice(0, 3).forEach((tag) => {
                const chip = document.createElement('span');
                chip.className = 'soraya-tag';
                chip.textContent = tag;
                tags.append(chip);
            });
            meta.append(tags);
        }

        const busyOverlay = document.createElement('span');
        busyOverlay.className = 'soraya-card-busy';
        busyOverlay.innerHTML = '<span class="soraya-spinner" aria-hidden="true"></span><span>در حال افزودن…</span>';

        main.append(cover, meta, busyOverlay);

        const more = document.createElement('button');
        more.type = 'button';
        more.className = 'soraya-card-more';
        more.title = 'جزئیات';
        more.setAttribute('aria-label', `جزئیات ${item.name}`);
        more.innerHTML = icon('dots');
        more.addEventListener('click', (event) => {
            event.stopPropagation();
            openDetails(item);
        });

        card.append(main, more);
        return card;
    }

    /** Theme-native card: the theme's own Explore card, with the store's busy overlay and details button. */
    function pageCardElement(item) {
        const card = document.createElement('article');
        card.className = 'ton-card soraya-card';
        card.dataset.id = item.id;
        card.dataset.kind = item.kind;
        card.setAttribute('role', 'listitem');
        if (state.busy.has(item.id)) card.classList.add('is-busy');

        const main = document.createElement('button');
        main.type = 'button';
        main.className = 'soraya-card-main';
        main.setAttribute('aria-label', `افزودن ${item.name}`);
        main.addEventListener('click', () => {
            Promise.resolve(opts.onImport(item)).catch((error) => console.error('[soraya-store]', error));
        });

        const img = document.createElement('img');
        img.loading = 'lazy';
        img.decoding = 'async';
        img.alt = '';
        img.src = absolute(item.thumbnail);
        img.addEventListener('error', () => img.remove(), { once: true });

        const shade = document.createElement('span');
        shade.className = 'ton-card-shade';

        // Match the theme's current card structure (media wrapper + body) so the
        // card keeps its height in the phone masonry layout.
        const media = document.createElement('span');
        media.className = 'ton-card-media';
        media.append(img, shade);

        const body = document.createElement('span');
        body.className = 'ton-card-body';
        const name = document.createElement('h3');
        name.textContent = item.name;
        body.append(name);

        if (item.tagline) {
            const tagline = document.createElement('p');
            tagline.textContent = item.tagline;
            body.append(tagline);
        }

        if (item.tags.length) {
            const tags = document.createElement('span');
            tags.className = 'ton-card-tags';
            item.tags.slice(0, 3).forEach((tag) => {
                const chip = document.createElement('span');
                chip.className = 'ton-tag';
                chip.textContent = tag;
                tags.append(chip);
            });
            body.append(tags);
        }

        const busyOverlay = document.createElement('span');
        busyOverlay.className = 'soraya-card-busy';
        busyOverlay.innerHTML = '<span class="soraya-spinner" aria-hidden="true"></span><span>در حال افزودن…</span>';

        main.append(media, body, busyOverlay);

        const more = document.createElement('button');
        more.type = 'button';
        more.className = 'soraya-card-more';
        more.title = 'جزئیات';
        more.setAttribute('aria-label', `جزئیات ${item.name}`);
        more.innerHTML = icon('dots');
        more.addEventListener('click', (event) => {
            event.stopPropagation();
            openDetails(item);
        });

        card.append(main, more);
        themeize(card);
        return card;
    }

    function cardElement(item) {
        return builtMode === 'page' ? pageCardElement(item) : modalCardElement(item);
    }

    function render() {
        const list = filtered();
        grid.replaceChildren(...list.map(cardElement));

        const counts = {
            characters: state.catalog ? state.catalog.characters.length : 0,
            worlds: state.catalog ? state.catalog.worlds.length : 0,
        };
        qa(`.${P()}-tabs button`).forEach((button) => {
            const count = button.querySelector(`.${P()}-count`);
            if (count) count.textContent = counts[button.dataset.tab] ? String(counts[button.dataset.tab]) : '';
            const active = button.dataset.tab === state.tab;
            button.classList.toggle('is-active', active);
            if (builtMode === 'page') button.classList.toggle('active', active);
            button.setAttribute('aria-selected', String(active));
        });

        const showError = Boolean(state.error) && !state.catalog;
        toggleState('loading', state.loading && !state.catalog);
        toggleState('error', showError);
        toggleState('empty', !state.loading && !state.error && Boolean(state.catalog) && list.length === 0);
        grid.hidden = showError || (state.loading && !state.catalog) || list.length === 0;

        if (state.error) {
            const errorText = q(`.${P()}-error-text`);
            if (errorText) errorText.textContent = state.error.message || String(state.error);
        }
    }

    async function loadCatalog(url = opts.catalogUrl, { force = false } = {}) {
        if (!url) {
            state.error = new Error('آدرس کاتالوگ تنظیم نشده است.');
            render();
            return;
        }
        if (state.loading) return;
        state.loading = true;
        state.error = null;
        setStatus('در حال دریافت فهرست…');
        render();
        try {
            if (typeof navigator !== 'undefined' && navigator.onLine === false) {
                throw new Error('offline');
            }
            const response = await fetchWithTimeout(url, { cache: force ? 'reload' : 'no-store', credentials: 'omit' });
            if (!response.ok) throw new Error(`HTTP ${response.status} — ${response.statusText || 'خطای شبکه'}`);
            const json = await response.json();
            const characters = Array.isArray(json?.characters) ? json.characters : [];
            const worlds = Array.isArray(json?.worlds) ? json.worlds : [];
            if (!characters.length && !worlds.length) throw new Error('کاتالوگ خالی است یا ساختار درستی ندارد.');
            state.catalog = {
                characters: characters.map((raw) => normalizeItem(raw, 'character')),
                worlds: worlds.map((raw) => normalizeItem(raw, 'world')),
            };
            state.baseUrl = new URL('.', new URL(url, document.baseURI)).href;
            state.offline = false;
            state.cachedAt = 0;
            writeCatalogCache(url, state.catalog, state.baseUrl);
            setStatus(`${state.catalog.characters.length} کاراکتر · ${state.catalog.worlds.length} جهان`);
        } catch (error) {
            const cached = readCatalogCache(url);
            if (cached) {
                state.catalog = cached.catalog;
                state.baseUrl = cached.baseUrl || state.baseUrl;
                state.offline = true;
                state.cachedAt = Number(cached.savedAt) || 0;
                setStatus(`آفلاین · آخرین فهرست ذخیره‌شده (${formatWhen(state.cachedAt)})`);
            } else if (state.catalog) {
                // Keep what is already on screen and only say why the refresh failed.
                state.offline = true;
                setStatus(friendlyError(error));
            } else {
                state.error = new Error(friendlyError(error));
                setStatus('خطا در دریافت فهرست');
                console.error('[soraya-store] catalog error', error);
            }
        } finally {
            state.loading = false;
            render();
            notifyCatalog();
        }
    }

    async function ensureCatalog() {
        if (!state.catalog && !state.loading) await loadCatalog(opts.catalogUrl);
        return state.catalog;
    }

    function refreshCatalog() {
        return loadCatalog(opts.catalogUrl, { force: true });
    }

    function closeSheet() {
        if (!sheet) return;
        sheet.hidden = true;
        sheet.classList.remove('is-open');
        sheetPanel.replaceChildren();
        // Keep keyboard focus inside the store, otherwise Escape stops reaching it.
        if (isOpen()) searchInput?.focus({ preventScroll: true });
    }

    function openSheet(build) {
        sheetPanel.replaceChildren();
        build(sheetPanel);
        if (builtMode === 'page') themeize(sheetPanel);
        sheet.hidden = false;
        void sheetPanel.offsetWidth;
        sheet.classList.add('is-open');
        const focusable = sheetPanel.querySelector('button, input, a[href]');
        focusable?.focus();
    }

    function sheetHeader(container, title) {
        const header = document.createElement('div');
        header.className = 'soraya-sheet-head';
        const heading = document.createElement('h2');
        heading.textContent = title;
        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'soraya-icon-btn';
        close.setAttribute('aria-label', 'بستن');
        close.innerHTML = icon('close');
        close.addEventListener('click', closeSheet);
        header.append(heading, close);
        container.append(header);
    }

    function openDetails(item) {
        openSheet((container) => {
            sheetHeader(container, item.kind === 'world' ? 'جهان' : 'کاراکتر');

            const body = document.createElement('div');
            body.className = 'soraya-sheet-body';

            const cover = document.createElement('div');
            cover.className = 'soraya-sheet-cover';
            cover.dataset.initial = (item.name || '?').trim().charAt(0);
            const img = document.createElement('img');
            img.src = absolute(item.thumbnail);
            img.alt = '';
            img.addEventListener('error', () => img.remove(), { once: true });
            cover.append(img);

            const info = document.createElement('div');
            info.className = 'soraya-sheet-info';

            const name = document.createElement('h3');
            name.textContent = item.name;
            info.append(name);

            if (item.tagline) {
                const tagline = document.createElement('p');
                tagline.className = 'soraya-sheet-tagline';
                tagline.textContent = item.tagline;
                info.append(tagline);
            }

            const facts = [
                item.creator ? `سازنده: ${item.creator}` : '',
                item.version ? `نسخه: ${item.version}` : '',
                item.format ? `قالب: ${item.format.toUpperCase()}` : '',
                item.bytes ? `حجم: ${formatBytes(item.bytes)}` : '',
            ].filter(Boolean);
            if (facts.length) {
                const meta = document.createElement('p');
                meta.className = 'soraya-sheet-meta';
                meta.textContent = facts.join(' · ');
                info.append(meta);
            }

            if (item.tags.length) {
                const tags = document.createElement('div');
                tags.className = 'soraya-tags';
                item.tags.forEach((tag) => {
                    const chip = document.createElement('span');
                    chip.className = 'soraya-tag';
                    chip.textContent = tag;
                    tags.append(chip);
                });
                info.append(tags);
            }

            body.append(cover, info);
            container.append(body);

            if (item.description) {
                const description = document.createElement('div');
                description.className = 'soraya-sheet-description';
                description.textContent = item.description;
                container.append(description);
            }

            const actions = document.createElement('div');
            actions.className = 'soraya-sheet-actions';

            const add = document.createElement('button');
            add.type = 'button';
            add.className = 'soraya-btn soraya-btn-primary';
            add.innerHTML = `${icon('download')}<span>${item.kind === 'world' ? 'افزودن جهان' : 'افزودن به SillyTavern'}</span>`;
            add.addEventListener('click', async () => {
                add.disabled = true;
                try {
                    await opts.onImport(item);
                } finally {
                    add.disabled = false;
                }
            });

            const cancel = document.createElement('button');
            cancel.type = 'button';
            cancel.className = 'soraya-btn soraya-btn-ghost';
            cancel.textContent = 'بستن';
            cancel.addEventListener('click', closeSheet);

            actions.append(add, cancel);
            container.append(actions);
        });
    }

    function openSettings() {
        if (opts.cloudLocked) return;
        openSheet((container) => {
            sheetHeader(container, 'تنظیمات صندوقچه');

            const visibility = document.createElement('label');
            visibility.className = 'soraya-toggle';
            const visibilityInput = document.createElement('input');
            visibilityInput.type = 'checkbox';
            visibilityInput.checked = opts.enabled !== false;
            const visibilityText = document.createElement('span');
            visibilityText.textContent = 'نمایش صندوقچه ثریا';
            visibility.append(visibilityInput, visibilityText);
            visibilityInput.addEventListener('change', () => {
                opts.enabled = visibilityInput.checked;
                opts.onEnabledChange?.(opts.enabled);
                toast(opts.enabled ? 'صندوقچه ثریا روشن شد' : 'صندوقچه ثریا خاموش شد', 'info');
            });
            container.append(visibility);

            const visibilityHint = document.createElement('p');
            visibilityHint.className = 'soraya-sheet-hint';
            visibilityHint.textContent = 'وقتی خاموش باشد، ورودی نوار کناری و منوی افزونه‌ها پنهان می‌شود. برای روشن‌کردن دوباره از بخش «افزونه‌ها» در تنظیمات SillyTavern استفاده کن.';
            container.append(visibilityHint);

            if (opts.cloudLocked) {
                const lockedNote = document.createElement('p');
                lockedNote.className = 'soraya-sheet-hint soraya-cloud-locked';
                lockedNote.dataset.locked = '1';
                lockedNote.textContent = 'تنظیمات ابری توسط مدیر قفل شده است؛ آدرس کاتالوگ و اتصال آروان قابل مشاهده و تغییر نیستند.';
                container.append(lockedNote);

                const closeRow = document.createElement('div');
                closeRow.className = 'soraya-sheet-actions';
                const closeBtn = document.createElement('button');
                closeBtn.type = 'button';
                closeBtn.className = 'soraya-btn soraya-btn-ghost';
                closeBtn.textContent = 'بستن';
                closeBtn.addEventListener('click', closeSheet);
                closeRow.append(closeBtn);
                container.append(closeRow);
                return;
            }

            const form = document.createElement('form');
            form.className = 'soraya-sheet-form';

            const label = document.createElement('label');
            label.textContent = 'آدرس کاتالوگ';
            const input = document.createElement('input');
            input.type = 'url';
            input.dir = 'ltr';
            input.placeholder = 'https://…/catalog.json';
            input.value = opts.catalogUrl || '';
            label.append(input);
            form.append(label);

            const hint = document.createElement('p');
            hint.className = 'soraya-sheet-hint';
            hint.textContent = 'این فایل باید از دامنه‌ی CDN یا فضای ابری آروان در دسترس باشد و CORS برای دامنه‌ی SillyTavern باز باشد.';
            form.append(hint);

            const actions = document.createElement('div');
            actions.className = 'soraya-sheet-actions';

            const save = document.createElement('button');
            save.type = 'submit';
            save.className = 'soraya-btn soraya-btn-primary';
            save.textContent = 'ذخیره و بازخوانی';

            const cancel = document.createElement('button');
            cancel.type = 'button';
            cancel.className = 'soraya-btn soraya-btn-ghost';
            cancel.textContent = 'انصراف';
            cancel.addEventListener('click', closeSheet);

            form.addEventListener('submit', (event) => {
                event.preventDefault();
                const value = input.value.trim();
                if (!value) {
                    input.focus();
                    return;
                }
                opts.catalogUrl = value;
                opts.onSettingsSave({ catalogUrl: value });
                state.catalog = null;
                closeSheet();
                toast('آدرس کاتالوگ ذخیره شد', 'success');
                loadCatalog(value);
            });

            actions.append(save, cancel);
            form.append(actions);
            container.append(form);
        });
    }

    function formatWhen(iso) {
        if (!iso) return '—';
        const date = new Date(iso);
        if (Number.isNaN(date.getTime())) return '—';
        try {
            return date.toLocaleString('fa-IR', { dateStyle: 'short', timeStyle: 'short' });
        } catch {
            return date.toISOString().slice(0, 16).replace('T', ' ');
        }
    }

    function openSync() {
        if (opts.cloudLocked) return;
        const sync = opts.sync;
        openSheet((container) => {
            sheetHeader(container, 'همگام‌سازی چت‌ها');

            if (!sync) {
                const note = document.createElement('p');
                note.className = 'soraya-sheet-hint';
                note.textContent = 'ماژول همگام‌سازی بارگذاری نشد.';
                container.append(note);
                return;
            }

            const s = sync.settings;
            const stats = sync.stats?.() || {};
            const locked = Boolean(sync.locked || opts.cloudLocked);
            const isConfigured = () => (typeof sync.configured === 'function'
                ? sync.configured()
                : Boolean(s.endpoint && s.token && s.user));

            const status = document.createElement('div');
            status.className = 'soraya-sync-status';
            const dot = document.createElement('span');
            dot.className = 'soraya-sync-dot';
            dot.dataset.on = String(Boolean(isConfigured() && s.enabled));
            const statusText = document.createElement('div');
            const headline = document.createElement('strong');
            headline.textContent = isConfigured()
                ? (s.enabled ? 'همگام‌سازی خودکار روشن است' : 'همگام‌سازی خودکار خاموش است')
                : 'سرویس لبه هنوز تنظیم نشده';
            const detail = document.createElement('span');
            detail.textContent = stats.lastSync
                ? `آخرین همگام‌سازی: ${formatWhen(stats.lastSync)} · ${stats.chats} چت`
                : 'هنوز همگام‌سازی نشده';
            statusText.append(headline, detail);
            status.append(dot, statusText);
            container.append(status);

            const form = document.createElement('form');
            form.className = 'soraya-sheet-form';

            const field = (labelText, value, { type = 'text', placeholder = '', dir = 'ltr', readOnly = false, hint = '' } = {}) => {
                const label = document.createElement('label');
                label.textContent = labelText;
                const input = document.createElement('input');
                input.type = type;
                input.dir = dir;
                input.placeholder = placeholder;
                input.value = value ?? '';
                input.readOnly = readOnly;
                input.autocomplete = 'off';
                input.spellcheck = false;
                label.append(input);
                if (hint) {
                    const note = document.createElement('span');
                    note.className = 'soraya-field-hint';
                    note.textContent = hint;
                    label.append(note);
                }
                form.append(label);
                return input;
            };

            let endpointInput = null;
            let tokenInput = null;
            let userInput = null;

            if (locked) {
                const lockedNote = document.createElement('p');
                lockedNote.className = 'soraya-sheet-hint soraya-cloud-locked';
                lockedNote.dataset.locked = '1';
                lockedNote.textContent = 'تنظیمات ابری توسط مدیر قفل شده است؛ اتصال آروان خودکار برقرار می‌شود و آدرس سرویس و کلید در دسترس کاربر نیست.';
                form.append(lockedNote);
            } else {
                endpointInput = field('آدرس سرویس لبه', s.endpoint, {
                    type: 'url',
                    placeholder: 'https://sync.example.ir',
                    hint: 'آدرس تابع لبه‌ی آروان که /v1/presign را ارائه می‌دهد',
                });
                tokenInput = field('توکن دسترسی', s.token, {
                    type: 'password',
                    placeholder: 'SYNC_TOKEN',
                    hint: 'همان مقداری که در متغیر SYNC_TOKEN پنل لبه گذاشتی',
                });
                userInput = field('نام کاربری همگام‌سازی', s.user, {
                    placeholder: 'default-user',
                    hint: 'فضای جداگانه‌ی هر کاربر؛ پیش‌فرض default-user',
                });
            }
            const deviceInput = field('شناسه‌ی این دستگاه', s.deviceId, { readOnly: true, hint: 'برای نام‌گذاری نسخه‌های تعارض' });

            const toggleRow = (labelText, key) => {
                const row = document.createElement('label');
                row.className = 'soraya-toggle';
                const input = document.createElement('input');
                input.type = 'checkbox';
                input.checked = Boolean(s[key]);
                const text = document.createElement('span');
                text.textContent = labelText;
                row.append(input, text);
                form.append(row);
                return input;
            };

            const enabledInput = toggleRow('همگام‌سازی فعال باشد', 'enabled');
            const autoInput = toggleRow('پس از هر پیام، چت جاری خودکار بارگذاری شود', 'autoPush');

            const progress = document.createElement('p');
            progress.className = 'soraya-sync-progress';
            progress.textContent = '';

            const actions = document.createElement('div');
            actions.className = 'soraya-sheet-actions';

            const saveBtn = document.createElement('button');
            saveBtn.type = 'submit';
            saveBtn.className = 'soraya-btn soraya-btn-primary';
            saveBtn.textContent = 'ذخیره‌ی تنظیمات';

            const syncBtn = document.createElement('button');
            syncBtn.type = 'button';
            syncBtn.className = 'soraya-btn soraya-btn-primary';
            syncBtn.textContent = 'همگام‌سازی اکنون';

            const pushBtn = document.createElement('button');
            pushBtn.type = 'button';
            pushBtn.className = 'soraya-btn soraya-btn-ghost';
            pushBtn.innerHTML = `${icon('upload')}<span>فرستادن همه</span>`;

            const pullBtn = document.createElement('button');
            pullBtn.type = 'button';
            pullBtn.className = 'soraya-btn soraya-btn-ghost';
            pullBtn.innerHTML = `${icon('download')}<span>آوردن از ابر</span>`;

            const pingBtn = document.createElement('button');
            pingBtn.type = 'button';
            pingBtn.className = 'soraya-btn soraya-btn-ghost';
            pingBtn.textContent = 'آزمایش اتصال';

            const runButtons = [syncBtn, pushBtn, pullBtn, pingBtn];
            const setRunning = (running) => runButtons.forEach((button) => {
                button.disabled = running;
            });

            const readForm = () => {
                const patch = {
                    enabled: enabledInput.checked,
                    autoPush: autoInput.checked,
                };
                if (!locked) {
                    patch.endpoint = endpointInput.value.trim();
                    patch.token = tokenInput.value.trim();
                    patch.user = userInput.value.trim() || 'default-user';
                }
                return patch;
            };

            const persist = () => {
                const patch = readForm();
                Object.assign(s, patch);
                opts.sync?.onSave?.(patch);
                deviceInput.value = s.deviceId;
                dot.dataset.on = String(Boolean(isConfigured() && s.enabled));
                headline.textContent = isConfigured()
                    ? (s.enabled ? 'همگام‌سازی خودکار روشن است' : 'همگام‌سازی خودکار خاموش است')
                    : 'سرویس لبه هنوز تنظیم نشده';
                return patch;
            };

            form.addEventListener('submit', (event) => {
                event.preventDefault();
                persist();
                toast('تنظیمات همگام‌سازی ذخیره شد', 'success');
            });

            const run = async (mode) => {
                persist();
                if (!isConfigured()) {
                    toast('اول آدرس سرویس و توکن را وارد کن', 'error');
                    endpointInput?.focus();
                    return;
                }
                setRunning(true);
                progress.textContent = 'در حال شروع…';
                try {
                    const summary = await sync.onSync(mode, (done, total, label) => {
                        progress.textContent = `${done} از ${total} — ${label}`;
                    });
                    const parts = [
                        summary.pushed ? `${summary.pushed} فرستاده شد` : '',
                        summary.pulled ? `${summary.pulled} دریافت شد` : '',
                        summary.conflicts ? `${summary.conflicts} نسخه‌ی تعارض` : '',
                        summary.failed ? `${summary.failed} خطا` : '',
                    ].filter(Boolean);
                    progress.textContent = parts.length ? parts.join(' · ') : 'همه‌چیز از قبل همگام بود';
                    detail.textContent = `آخرین همگام‌سازی: ${formatWhen(sync.stats?.().lastSync)} · ${sync.stats?.().chats ?? 0} چت`;
                    toast(summary.failed ? 'همگام‌سازی با خطا تمام شد' : 'همگام‌سازی انجام شد', summary.failed ? 'error' : 'success');
                    if (summary.errors?.length) {
                        console.warn('[soraya-sync] errors', summary.errors);
                    }
                } catch (error) {
                    progress.textContent = '';
                    toast(friendlyError(error) || 'همگام‌سازی ناموفق بود', 'error');
                } finally {
                    setRunning(false);
                }
            };

            syncBtn.addEventListener('click', () => run('both'));
            pushBtn.addEventListener('click', () => run('push'));
            pullBtn.addEventListener('click', () => run('pull'));
            pingBtn.addEventListener('click', async () => {
                persist();
                if (!isConfigured()) {
                    toast('اول آدرس سرویس را وارد کن', 'error');
                    return;
                }
                setRunning(true);
                progress.textContent = 'در حال آزمایش…';
                try {
                    const info = await sync.onPing();
                    progress.textContent = `اتصال برقرار است · سطل ${info?.bucket ?? '?'} · کاربر ${info?.user ?? '?'}`;
                    toast('اتصال به سرویس لبه برقرار است', 'success');
                } catch (error) {
                    progress.textContent = '';
                    toast(friendlyError(error) || 'اتصال برقرار نشد', 'error');
                } finally {
                    setRunning(false);
                }
            });

            actions.append(syncBtn, pushBtn, pullBtn, pingBtn, saveBtn);
            form.append(progress, actions);
            container.append(form);

            const note = document.createElement('p');
            note.className = 'soraya-sheet-hint';
            note.textContent = 'چت‌ها فشرده‌شده در سطل خصوصی ذخیره می‌شوند؛ سرویس لبه فقط نشانی امضاشده می‌سازد و محتوای چت را نمی‌بیند. اگر یک چت هم روی ابر و هم روی دستگاه تغییر کرده باشد، نسخه‌ی محلی در پوشه‌ی conflicts نگه داشته می‌شود.';
            container.append(note);
        });
    }

    function applyTheme(theme) {
        const next = theme === 'dawn' ? 'dawn' : 'night';
        if (!root) return next;
        root.dataset.theme = next;
        if (themeBtn) {
            themeBtn.innerHTML = next === 'dawn' ? ICON.moon : ICON.sun;
            themeBtn.title = next === 'dawn' ? 'تم شب' : 'تم سپیده';
        }
        return next;
    }

    /** Keeps the sidebar entry highlighted while the store page is open (the theme resets it). */
    function setSidebarActive(on) {
        activeKeeper?.disconnect();
        activeKeeper = null;
        const button = document.getElementById('soraya-store-sidebar-item');
        if (!button) return;
        if (!on) {
            button.classList.remove('active');
            return;
        }
        const keep = () => {
            if (document.body.classList.contains('ton-store-open') && !button.classList.contains('active')) {
                button.classList.add('active');
            }
        };
        keep();
        activeKeeper = new MutationObserver(keep);
        activeKeeper.observe(button, { attributes: true, attributeFilter: ['class'] });
    }

    function open() {
        const mode = resolveMode();
        if (mode !== builtMode) {
            if (root?.isConnected) root.remove();
            document.body.classList.remove('soraya-lock', 'ton-store-open');
            build(mode);
        }
        if (!root.isConnected) document.body.append(root);
        state.lastFocus = document.activeElement;
        if (builtMode === 'page') {
            document.body.classList.add('ton-store-open');
            setSidebarActive(true);
        } else {
            root.hidden = false;
            document.body.classList.add('soraya-lock');
            void root.offsetWidth;
            root.classList.add('is-open');
        }
        if (!state.catalog && !state.loading) loadCatalog();
        setTimeout(() => searchInput?.focus({ preventScroll: true }), 120);
    }

    function close() {
        closeSheet();
        if (builtMode === 'page') {
            document.body.classList.remove('ton-store-open');
            setSidebarActive(false);
        } else if (root) {
            root.classList.remove('is-open');
            document.body.classList.remove('soraya-lock');
            setTimeout(() => {
                if (root && !root.classList.contains('is-open')) root.hidden = true;
            }, 220);
        }
        if (state.lastFocus instanceof HTMLElement) state.lastFocus.focus();
    }

    function setBusy(id, busy) {
        if (busy) state.busy.add(id);
        else state.busy.delete(id);
        const card = Array.from(grid.children).find((el) => el.dataset.id === id);
        if (card) {
            card.classList.toggle('is-busy', busy);
            card.querySelector(`.${P()}-card-main`)?.toggleAttribute('disabled', busy);
        }
    }

    function onRootClick(event) {
        const target = event.target.closest('[data-action], [data-close], [data-sheet-close], [data-tab]');
        if (!target) return;
        if (target.dataset.close) return close();
        if (target.dataset.sheetClose) return closeSheet();
        if (target.dataset.tab) {
            state.tab = target.dataset.tab === 'worlds' ? 'worlds' : 'characters';
            render();
            return;
        }
        switch (target.dataset.action) {
            case 'close':
                return close();
            case 'retry':
                return loadCatalog(opts.catalogUrl, { force: true });
            case 'refresh':
                setStatus('در حال بازخوانی…');
                return loadCatalog(opts.catalogUrl, { force: true });
            case 'settings':
                return openSettings();
            case 'sync':
                return openSync();
            case 'theme': {
                const next = applyTheme(root.dataset.theme === 'dawn' ? 'night' : 'dawn');
                opts.theme = next;
                opts.onThemeChange(next);
                return;
            }
        }
    }

    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !isOpen()) return;
        event.stopPropagation();
        if (sheet && !sheet.hidden) closeSheet();
        else close();
    });

    window.addEventListener('online', () => {
        if (state.offline && isOpen()) loadCatalog(opts.catalogUrl, { force: true });
    });

    build(resolveMode());

    return {
        get root() {
            return root;
        },
        open,
        close,
        openSync,
        openDetails,
        loadCatalog,
        ensureCatalog,
        refreshCatalog,
        setBusy,
        setStatus,
        toast,
        resolve: absolute,
        isBusy: (id) => state.busy.has(id),
        isEnabled: () => opts.enabled !== false,
        setEnabled(value) {
            opts.enabled = value !== false;
        },
        importItem: (item) => opts.onImport(item),
        onCatalogChange(listener) {
            if (typeof listener !== 'function') return () => {};
            catalogListeners.add(listener);
            return () => catalogListeners.delete(listener);
        },
        get mode() {
            return builtMode;
        },
        get sync() {
            return opts.sync;
        },
        get catalog() {
            return state.catalog;
        },
        get offline() {
            return state.offline;
        },
        get error() {
            return state.error;
        },
        setCatalogUrl(url) {
            opts.catalogUrl = url;
        },
    };
}
