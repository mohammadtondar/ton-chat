/**
 * صندوقچه ثریا — character & world store for SillyTavern.
 * Step 1: browse a catalog hosted on ArvanCloud Object Storage and import cards.
 * Step 2: chat history sync through ArvanCloud Edge Computing (sync.js).
 */

import { extension_settings } from '../../../extensions.js';
import { characters, getCharacters, getRequestHeaders, saveSettingsDebounced } from '../../../../script.js';
import { updateWorldInfoList, world_names } from '../../../world-info.js';
import { eventSource, event_types } from '../../../events.js';
import { createStore } from './ui.js';
import { createSync } from './sync.js';

const MODULE = 'soraya_store';
const MENU_ID = 'soraya-store-menu-item';
const SIDEBAR_ID = 'soraya-store-sidebar-item';
const SETTINGS_ID = 'soraya_store_container';
const ENABLED_ID = 'soraya_store_enabled';
const CLOUD_CONFIG_FILE = 'cloud.local.json';
const DEFAULTS = {
    catalogUrl: 'https://sorayachat.s3.ir-thr-at1.arvanstorage.ir/catalog.json',
    theme: 'night',
    enabled: true,
};

const SYNC_DEFAULTS = {
    enabled: false,
    autoPush: true,
    endpoint: '',
    token: '',
    user: 'default-user',
    deviceId: '',
    state: {},
    lastSync: '',
};

const AUTO_PUSH_DELAY = 6000;

let store = null;
let sync = null;
let started = false;
let autoPushTimer = null;
let cloud = null;

/**
 * Cloud settings are owned by the host, not by whoever opens the store.
 * `cloud.local.json` sits next to this module and is never committed; when it
 * exists, its values win over anything stored in extension settings.
 */
async function loadCloudConfig() {
    try {
        const url = new URL(`./${CLOUD_CONFIG_FILE}`, import.meta.url);
        const response = await fetch(url, { cache: 'no-store', credentials: 'omit' });
        if (!response.ok) return null;
        const data = await response.json();
        if (!data || typeof data !== 'object') return null;

        const managed = { locked: data.locked !== false };
        for (const key of ['catalogUrl', 'endpoint', 'token', 'user']) {
            const value = data[key];
            if (typeof value === 'string' && value.trim()) managed[key] = value.trim();
        }
        if (!managed.endpoint && !managed.token && !managed.catalogUrl) return null;
        return managed;
    } catch (error) {
        console.warn('[soraya_store] cloud config was not loaded', error);
        return null;
    }
}

/** Re-applies host-owned cloud values; returns true when something changed. */
function applyManagedCloud(current) {
    if (!cloud) return false;
    let changed = false;
    if (cloud.catalogUrl && current.catalogUrl !== cloud.catalogUrl) {
        current.catalogUrl = cloud.catalogUrl;
        changed = true;
    }
    for (const key of ['endpoint', 'token', 'user']) {
        if (cloud[key] && current.sync[key] !== cloud[key]) {
            current.sync[key] = cloud[key];
            changed = true;
        }
    }
    return changed;
}

function settings() {
    if (!extension_settings[MODULE] || typeof extension_settings[MODULE] !== 'object') {
        extension_settings[MODULE] = {};
    }
    const current = extension_settings[MODULE];
    if (!current.catalogUrl) current.catalogUrl = DEFAULTS.catalogUrl;
    if (current.theme !== 'dawn') current.theme = 'night';
    if (typeof current.enabled !== 'boolean') current.enabled = DEFAULTS.enabled;
    if (!current.sync || typeof current.sync !== 'object') current.sync = {};
    for (const [key, value] of Object.entries(SYNC_DEFAULTS)) {
        if (current.sync[key] === undefined) current.sync[key] = typeof value === 'object' ? JSON.parse(JSON.stringify(value)) : value;
    }
    return current;
}

function isEnabled() {
    return settings().enabled !== false;
}

function isOffline() {
    return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function basename(path) {
    return String(path || '').split('/').pop() || '';
}

async function fetchCardFile(item) {
    const url = store.resolve(item.file);
    let response;
    try {
        response = await fetch(url, { cache: 'no-store', credentials: 'omit' });
    } catch {
        throw new Error('اینترنت در دسترس نیست؛ دریافت فایل ممکن نشد.');
    }
    if (!response.ok) throw new Error(`دریافت فایل ناموفق بود (HTTP ${response.status})`);
    const blob = await response.blob();
    const name = basename(item.file) || `${item.id}.${item.format}`;
    return new File([blob], name, { type: blob.type || 'application/octet-stream' });
}

async function importCharacter(item) {
    const avatar = `${item.id}.png`;
    const exists = characters.some((character) => character.avatar === avatar || character.name === item.name);
    if (exists && !window.confirm(`«${item.name}» از قبل در SillyTavern هست. جایگزین شود؟`)) {
        return false;
    }

    const file = await fetchCardFile(item);
    const form = new FormData();
    form.append('avatar', file);
    form.append('file_type', item.format);
    if (item.id) form.append('preserved_name', item.id);

    const response = await fetch('/api/characters/import', {
        method: 'POST',
        headers: getRequestHeaders({ omitContentType: true }),
        body: form,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.error || !data.file_name) {
        throw new Error('ایمپورت کاراکتر ناموفق بود؛ فایل کارت معتبر است؟');
    }

    await getCharacters();
    return true;
}

async function importWorld(item) {
    if (Array.isArray(world_names) && world_names.includes(item.id)) {
        const replace = window.confirm(`جهان «${item.name}» از قبل هست. جایگزین شود؟`);
        if (!replace) return false;
    }

    const file = await fetchCardFile(item);
    const form = new FormData();
    form.append('avatar', file);

    const response = await fetch('/api/worldinfo/import', {
        method: 'POST',
        headers: getRequestHeaders({ omitContentType: true }),
        body: form,
    });
    if (!response.ok) throw new Error(`ایمپورت جهان ناموفق بود (HTTP ${response.status})`);

    const data = await response.json().catch(() => ({}));
    await updateWorldInfoList();
    return data.name || item.name;
}

async function handleImport(item) {
    if (!store || store.isBusy(item.id)) return;
    store.setBusy(item.id, true);
    store.setStatus(`در حال دریافت «${item.name}»…`);
    try {
        if (item.kind === 'world') {
            const imported = await importWorld(item);
            if (imported) store.toast(`جهان «${item.name}» اضافه شد`, 'success');
        } else {
            const added = await importCharacter(item);
            if (added) store.toast(`کاراکتر «${item.name}» اضافه شد`, 'success');
        }
        store.setStatus('آماده');
    } catch (error) {
        console.error('[soraya-store] import failed', error);
        store.toast(error instanceof Error ? error.message : 'افزودن ناموفق بود', 'error');
        store.setStatus('خطا');
    } finally {
        store.setBusy(item.id, false);
    }
}

function addMenuButton() {
    if (!isEnabled()) return true;
    // Inside the Soraya theme the store is a first-class part of the sidebar,
    // so it must not also appear as a generic SillyTavern extension entry.
    if (isThemeActive()) {
        document.getElementById(MENU_ID)?.remove();
        return true;
    }
    if (document.getElementById(MENU_ID)) return true;
    const menu = document.getElementById('extensionsMenu');
    if (!menu) return false;

    const item = $(`
        <div id="${MENU_ID}" class="list-group-item flex-container flexGap5 interactable" tabindex="0" role="button" aria-label="صندوقچه ثریا">
            <div class="fa-solid fa-box-open extensionsMenuExtensionButton"></div>
            <span>صندوقچه ثریا</span>
        </div>`);
    item.on('click', () => store?.open());
    item.on('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            store?.open();
        }
    });
    $(menu).append(item);
    return true;
}

function isThemeActive() {
    return document.body.classList.contains('ton-layout') && Boolean(document.getElementById('ton-side'));
}

/** The theme can finish building after the store: drop the fallback menu entry once it does. */
function watchThemeForMenu() {
    if (isThemeActive()) {
        document.getElementById(MENU_ID)?.remove();
        document.getElementById(SIDEBAR_ID)?.remove();
        return;
    }
    const observer = new MutationObserver(() => {
        if (!document.body.classList.contains('ton-layout')) return;
        document.getElementById(MENU_ID)?.remove();
        document.getElementById(SIDEBAR_ID)?.remove();
        observer.disconnect();
    });
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
}

function addSidebarButton() {
    if (!isEnabled()) return true;
    // Soraya's Explore page already shows the store shelves; a second sidebar
    // entry would duplicate the same destination.
    if (isThemeActive()) {
        document.getElementById(SIDEBAR_ID)?.remove();
        return true;
    }
    if (document.getElementById(SIDEBAR_ID)) return true;
    const sidebar = document.querySelector('#ton-side .ton-nav-main');
    if (!sidebar) return false;

    const button = document.createElement('button');
    button.type = 'button';
    button.id = SIDEBAR_ID;
    button.className = 'ton-nav';
    const icon = document.createElement('i');
    icon.className = 'fa-solid fa-box-open fa-fw';
    const label = document.createElement('span');
    label.textContent = sidebar.closest('#ton-side').lang === 'fa' ? 'صندوقچه ثریا' : 'Soraya Store';
    button.append(icon, label);
    button.addEventListener('click', () => store?.open());
    sidebar.append(button);
    return true;
}

let sidebarObserver = null;

function whenSidebarReady() {
    if (addSidebarButton()) return;
    if (sidebarObserver) return;
    sidebarObserver = new MutationObserver(() => {
        if (!addSidebarButton()) return;
        sidebarObserver?.disconnect();
        sidebarObserver = null;
    });
    sidebarObserver.observe(document.body, { childList: true, subtree: true });
}

function whenMenuReady(callback, attempts = 60) {
    if (callback()) return;
    if (attempts <= 0) {
        console.warn('[soraya-store] extensions menu never appeared; open via window.sorayaStore.open()');
        return;
    }
    setTimeout(() => whenMenuReady(callback, attempts - 1), 500);
}

/** SillyTavern's own Extensions panel: the store can be switched off from here. */
function addSettingsPanel() {
    if (document.getElementById(SETTINGS_ID)) return true;
    const host = document.getElementById('extensions_settings') || document.getElementById('extensions_settings2');
    if (!host) return false;

    const box = document.createElement('div');
    box.id = SETTINGS_ID;
    box.className = 'extension_container soraya-store-settings';
    box.innerHTML = `
        <div class="soraya-store-settings-title"><i class="fa-solid fa-box-open"></i><b>صندوقچه ثریا</b></div>
        <label class="checkbox_label" for="${ENABLED_ID}">
            <input id="${ENABLED_ID}" type="checkbox">
            <span>نمایش صندوقچه ثریا</span>
        </label>
        <small class="soraya-store-settings-hint">وقتی خاموش باشد، ورودی نوار کناری و منوی افزونه‌ها پنهان می‌شود؛ کاتالوگ و چت‌ها دست‌نخورده می‌مانند.</small>`;
    host.append(box);

    const input = box.querySelector(`#${ENABLED_ID}`);
    input.checked = isEnabled();
    input.addEventListener('change', () => {
        settings().enabled = input.checked;
        applyVisibility();
        saveSettingsDebounced();
    });
    return true;
}

function applyVisibility() {
    const input = document.getElementById(ENABLED_ID);
    if (input) input.checked = isEnabled();
    store?.setEnabled?.(isEnabled());
    announceChange();

    if (isEnabled()) {
        whenMenuReady(addMenuButton);
        whenSidebarReady();
        return;
    }

    store?.close();
    document.getElementById(MENU_ID)?.remove();
    document.getElementById(SIDEBAR_ID)?.remove();
}

/** Tells the theme to refresh its store shelves. */
function announceChange() {
    try {
        document.dispatchEvent(new CustomEvent('soraya-store-change'));
    } catch (error) {
        console.warn('[soraya-store] could not announce change', error);
    }
}

function scheduleAutoPush() {
    if (!sync?.settings.enabled || !sync.settings.autoPush) return;
    if (isOffline()) return;
    clearTimeout(autoPushTimer);
    autoPushTimer = setTimeout(async () => {
        try {
            const result = await sync.pushActiveChat();
            if (result) {
                saveSettingsDebounced();
                store?.setStatus(`همگام شد · ${result.messages} پیام`);
            }
        } catch (error) {
            console.warn('[soraya-sync] auto push failed', error);
            store?.setStatus('همگام‌سازی خودکار ناموفق بود');
        }
    }, AUTO_PUSH_DELAY);
}

async function init() {
    if (started) return;
    started = true;

    cloud = await loadCloudConfig();
    const current = settings();
    if (applyManagedCloud(current)) saveSettingsDebounced();

    sync = createSync({
        settings: current.sync,
        onStatus: (text) => store?.setStatus(text),
    });

    store = createStore({
        catalogUrl: current.catalogUrl,
        theme: current.theme,
        cloudLocked: Boolean(cloud?.locked),
        enabled: current.enabled !== false,
        getMode: () => (document.body.classList.contains('ton-layout') && document.getElementById('ton-side') ? 'page' : 'modal'),
        onImport: handleImport,
        onEnabledChange: (enabled) => {
            current.enabled = enabled;
            applyVisibility();
            saveSettingsDebounced();
        },
        onThemeChange: (theme) => {
            current.theme = theme === 'dawn' ? 'dawn' : 'night';
            saveSettingsDebounced();
        },
        onSettingsSave: ({ catalogUrl }) => {
            current.catalogUrl = catalogUrl;
            applyManagedCloud(current);
            saveSettingsDebounced();
        },
        sync: {
            settings: current.sync,
            locked: Boolean(cloud?.locked),
            configured: () => sync.configured(),
            onSave: () => {
                applyManagedCloud(current);
                saveSettingsDebounced();
            },
            onSync: async (mode, onProgress) => {
                const summary = await sync.syncAll({ mode, onProgress });
                saveSettingsDebounced();
                store?.setStatus('آماده');
                return summary;
            },
            onPing: () => sync.ping(),
            stats: () => sync.stats(),
        },
    });

    globalThis.sorayaStore = store;
    applyVisibility();
    watchThemeForMenu();
    whenMenuReady(addSettingsPanel);

    // The theme's own navigation must take the page back from the store.
    document.addEventListener('click', (event) => {
        if (!document.body.classList.contains('ton-store-open')) return;
        const target = event.target instanceof Element ? event.target : null;
        if (target?.closest('#ton-side [data-nav], #ton-side .ton-chat-item')) store?.close();
    }, true);

    const autoPushEvents = [
        event_types.MESSAGE_SENT,
        event_types.MESSAGE_EDITED,
        event_types.MESSAGE_DELETED,
        event_types.MESSAGE_SWIPED,
        event_types.GENERATION_ENDED,
    ];
    for (const eventName of autoPushEvents) {
        eventSource.on(eventName, scheduleAutoPush);
    }
}

jQuery(() => {
    init().catch((error) => console.error('[soraya_store] init failed', error));
});

export { init };
