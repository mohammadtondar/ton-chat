/**
 * صندوقچه ثریا — chat sync client.
 *
 * The ArvanCloud edge function never touches chat bytes: it authenticates the
 * bearer token and returns short-lived presigned S3 URLs. Uploads and downloads
 * therefore go straight from this page to Arvan Object Storage.
 *
 * Object layout:  sync/<user>/chats/<avatar>/<chat>.jsonl.gz
 * Conflicts:      sync/<user>/conflicts/<avatar>/<chat>.jsonl__<device>__<time>.jsonl.gz
 */

import { getContext } from '../../../st-context.js';
import { getRequestHeaders } from '../../../../script.js';

const CONCURRENCY = 4;
const GZIP_TYPE = 'application/gzip';

/* ── helpers ──────────────────────────────────────────────── */

function stripPng(avatar) {
    return String(avatar || '').replace(/\.png$/i, '');
}

function chatKey(user, avatar, fileName) {
    return `sync/${user}/chats/${stripPng(avatar)}/${fileName}.gz`;
}

function conflictKey(user, avatar, fileName, deviceId) {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..+$/, '').replace('T', '-');
    return `sync/${user}/conflicts/${stripPng(avatar)}/${fileName}__${deviceId}__${stamp}.jsonl.gz`;
}

function parseJsonl(text) {
    return String(text)
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => JSON.parse(line));
}

function serialize(chat) {
    return (Array.isArray(chat) ? chat : []).map((message) => JSON.stringify(message)).join('\n');
}

function canonical(text) {
    try {
        return serialize(parseJsonl(text));
    } catch {
        return String(text);
    }
}

async function sha256Hex(text) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function gzip(text) {
    const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function gunzip(bytes) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).text();
}

async function pool(items, worker) {
    const results = new Array(items.length);
    let cursor = 0;
    const runners = Array.from({ length: Math.min(CONCURRENCY, items.length) }, async () => {
        while (cursor < items.length) {
            const index = cursor++;
            results[index] = await worker(items[index], index);
        }
    });
    await Promise.all(runners);
    return results;
}

function newDeviceId() {
    const random = crypto.getRandomValues(new Uint8Array(3));
    return `dev-${Array.from(random, (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

/* ── factory ──────────────────────────────────────────────── */

export function createSync({ settings, onStatus = () => {} }) {
    const state = settings;
    if (!state.deviceId) state.deviceId = newDeviceId();
    if (!state.user) state.user = 'default-user';
    if (!state.state || typeof state.state !== 'object') state.state = {};
    if (typeof state.enabled !== 'boolean') state.enabled = false;
    if (typeof state.autoPush !== 'boolean') state.autoPush = true;

    function configured() {
        return Boolean(String(state.endpoint || '').trim() && String(state.token || '').trim() && state.user);
    }

    function endpoint() {
        return String(state.endpoint || '').trim().replace(/\/+$/, '');
    }

    async function api(pathname, init = {}) {
        const headers = { authorization: `Bearer ${state.token}` };
        if (init.body) headers['content-type'] = 'application/json';
        const response = await fetch(`${endpoint()}${pathname}`, { ...init, headers });
        const text = await response.text();
        let data = null;
        try {
            data = text ? JSON.parse(text) : null;
        } catch {
            data = { raw: text };
        }
        if (!response.ok) {
            throw new Error(data?.message || data?.error || `HTTP ${response.status}`);
        }
        return data;
    }

    async function ping() {
        const response = await fetch(`${endpoint()}/v1/ping`, { cache: 'no-store' });
        if (!response.ok) throw new Error(`سرویس لبه پاسخ نداد (HTTP ${response.status})`);
        return response.json();
    }

    async function manifest(prefix = 'chats') {
        const data = await api(`/v1/manifest?prefix=${encodeURIComponent(prefix)}`);
        return Array.isArray(data?.objects) ? data.objects : [];
    }

    async function presign(method, key) {
        const data = await api('/v1/presign', { method: 'POST', body: JSON.stringify({ method, key }) });
        if (!data?.url) throw new Error('نشانی امضاشده دریافت نشد.');
        return data.url;
    }

    /* ── SillyTavern chat I/O ─────────────────────────────── */

    async function listLocalChats() {
        const context = getContext();
        const avatars = (context.characters || [])
            .map((character) => character?.avatar)
            .filter(Boolean);

        const perCharacter = await pool(avatars, async (avatar) => {
            try {
                const response = await fetch('/api/characters/chats', {
                    method: 'POST',
                    headers: getRequestHeaders(),
                    body: JSON.stringify({ avatar_url: avatar, simple: true }),
                });
                if (!response.ok) return [];
                const files = await response.json();
                if (!Array.isArray(files)) return [];
                return files
                    .map((file) => file?.file_name)
                    .filter((name) => typeof name === 'string' && name.endsWith('.jsonl'))
                    .map((fileName) => ({ avatar, fileName }));
            } catch {
                return [];
            }
        });

        return perCharacter.flat();
    }

    async function readChat(avatar, fileName) {
        const response = await fetch('/api/chats/export', {
            method: 'POST',
            headers: getRequestHeaders(),
            body: JSON.stringify({ avatar_url: avatar, file: fileName, format: 'jsonl', exportfilename: fileName }),
        });
        if (!response.ok) throw new Error(`خواندن چت ناموفق بود (HTTP ${response.status})`);
        const data = await response.json();
        return String(data?.result ?? '');
    }

    async function writeChat(avatar, fileName, chat) {
        const response = await fetch('/api/chats/save', {
            method: 'POST',
            headers: getRequestHeaders(),
            body: JSON.stringify({
                avatar_url: avatar,
                file_name: fileName.replace(/\.jsonl$/i, ''),
                chat,
                force: true,
            }),
        });
        if (!response.ok) throw new Error(`نوشتن چت ناموفق بود (HTTP ${response.status})`);
    }

    /* ── transfer primitives ──────────────────────────────── */

    async function uploadText(key, text) {
        const body = await gzip(text);
        const url = await presign('PUT', key);
        const response = await fetch(url, { method: 'PUT', body, headers: { 'content-type': GZIP_TYPE } });
        if (!response.ok) throw new Error(`بارگذاری ناموفق بود (HTTP ${response.status})`);
        const etag = (response.headers.get('etag') || '').replace(/"/g, '');
        if (etag) return etag;
        const objects = await manifest('chats');
        return objects.find((object) => object.key === key)?.etag || '';
    }

    async function downloadText(key) {
        const url = await presign('GET', key);
        const response = await fetch(url);
        if (!response.ok) throw new Error(`دریافت ناموفق بود (HTTP ${response.status})`);
        return gunzip(new Uint8Array(await response.arrayBuffer()));
    }

    /* ── sync engine ──────────────────────────────────────── */

    async function syncAll({ mode = 'both', onProgress = () => {} } = {}) {
        if (!configured()) throw new Error('سرویس همگام‌سازی تنظیم نشده است.');

        onStatus('در حال خواندن فهرست ابر…');
        const remoteObjects = await manifest('chats');
        const remote = new Map(remoteObjects.map((object) => [object.key, object]));

        onStatus('در حال فهرست‌کردن چت‌های محلی…');
        const localChats = await listLocalChats();
        const local = new Map(localChats.map((chat) => [chatKey(state.user, chat.avatar, chat.fileName), chat]));

        const keys = Array.from(new Set([...remote.keys(), ...local.keys()])).sort();
        const summary = { pushed: 0, pulled: 0, conflicts: 0, skipped: 0, failed: 0, errors: [] };
        let done = 0;

        await pool(keys, async (key) => {
            const label = key.split('/').pop().replace(/\.jsonl\.gz$/, '');
            onProgress(++done, keys.length, label);
            try {
                const outcome = await syncOne(key, { mode, remote: remote.get(key), local: local.get(key), summary });
                if (outcome === 'skip') summary.skipped++;
            } catch (error) {
                summary.failed++;
                summary.errors.push(`${label}: ${error?.message || error}`);
                console.warn('[soraya-sync] failed', key, error);
            }
        });

        state.lastSync = new Date().toISOString();
        state.lastSummary = summary;
        return summary;
    }

    async function syncOne(key, { mode, remote, local, summary }) {
        const previous = state.state[key] || {};
        const localEntry = local;
        const remoteEntry = remote;

        if (mode === 'push' && !localEntry) return 'skip';
        if (mode === 'pull' && !remoteEntry) return 'skip';

        let localText = null;
        let localHash = '';
        if (localEntry) {
            localText = canonical(await readChat(localEntry.avatar, localEntry.fileName));
            localHash = await sha256Hex(localText);
        }

        const localChanged = Boolean(localEntry) && localHash !== previous.hash;
        const remoteChanged = Boolean(remoteEntry) && remoteEntry.etag !== previous.etag;

        const wantPush = mode === 'push'
            || (mode === 'both' && localChanged);
        const wantPull = mode === 'pull'
            || (mode === 'both' && !localChanged && remoteChanged);

        if (mode === 'both' && localChanged && remoteChanged) {
            if (localEntry && localText) {
                await uploadText(conflictKey(state.user, localEntry.avatar, localEntry.fileName, state.deviceId), localText);
                summary.conflicts++;
            }
        }

        if (wantPush && localEntry && localText !== null) {
            const etag = await uploadText(key, localText);
            state.state[key] = { etag, hash: localHash, syncedAt: new Date().toISOString() };
            summary.pushed++;
            return 'push';
        }

        if (wantPull && remoteEntry) {
            const [avatar] = key.split('/').slice(3, 4);
            const fileName = key.split('/').pop().replace(/\.gz$/, '');
            const text = canonical(await downloadText(key));
            if (localEntry && localText !== null && localChanged) {
                await uploadText(conflictKey(state.user, localEntry.avatar, localEntry.fileName, state.deviceId), localText);
                summary.conflicts++;
            }
            await writeChat(`${avatar}.png`, fileName, parseJsonl(text));
            state.state[key] = { etag: remoteEntry.etag, hash: await sha256Hex(text), syncedAt: new Date().toISOString() };
            summary.pulled++;
            return 'pull';
        }

        return 'skip';
    }

    /** Pushes the chat that is open right now, straight from memory. */
    async function pushActiveChat() {
        if (!configured() || !state.enabled || !state.autoPush) return null;
        const context = getContext();
        if (context.groupId) return null;

        const character = context.characters?.[context.characterId];
        const fileName = context.chatId;
        if (!character?.avatar || !fileName || !Array.isArray(context.chat) || !context.chat.length) return null;

        const key = chatKey(state.user, character.avatar, fileName);
        const text = serialize(context.chat);
        const hash = await sha256Hex(text);
        const previous = state.state[key] || {};
        if (previous.hash === hash) return null;

        const etag = await uploadText(key, text);
        state.state[key] = { etag, hash, syncedAt: new Date().toISOString() };
        return { key, messages: context.chat.length };
    }

    function forget(key) {
        delete state.state[key];
    }

    function stats() {
        const entries = Object.values(state.state);
        const last = entries.map((entry) => entry.syncedAt).filter(Boolean).sort().pop();
        return { chats: entries.length, lastSync: last || state.lastSync || '' };
    }

    return {
        settings: state,
        configured,
        ping,
        manifest,
        syncAll,
        pushActiveChat,
        listLocalChats,
        forget,
        stats,
        chatKey: (avatar, fileName) => chatKey(state.user, avatar, fileName),
    };
}
