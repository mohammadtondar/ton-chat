#!/usr/bin/env node
/**
 * Live smoke test against the running SillyTavern instance.
 *
 * Opens the store, checks that the real catalog renders, and (when the cloud
 * panel is not locked) opens the sync sheet and runs "آزمایش اتصال" against the
 * configured edge endpoint. In locked mode it asserts that the settings/cloud
 * entries are hidden from the user. It never creates, edits or deletes chats.
 *
 *   $env:PLAYWRIGHT_MODULE = "file:///.../playwright/index.mjs"
 *   node qa-live.mjs                       # http://127.0.0.1:8000
 *   node qa-live.mjs --url http://127.0.0.1:8000 --shot out.png
 *   node qa-live.mjs --push                # also uploads every local chat (no local writes)
 */

import path from 'node:path';

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
    const index = argv.indexOf(name);
    return index >= 0 && argv[index + 1] ? argv[index + 1] : fallback;
};

const url = flag('--url', process.env.ST_URL || 'http://127.0.0.1:8000/');
const shot = flag('--shot', path.resolve(process.cwd(), '../../.browser-screenshots/soraya-sync/live-sync.png'));
const push = argv.includes('--push');

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');

let passed = 0;
let failed = 0;
const check = (name, ok, detail = '') => {
    if (ok) {
        passed += 1;
        console.log(`  ok   ${name}`);
    } else {
        failed += 1;
        console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`);
    }
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const errors = [];
page.on('pageerror', (error) => errors.push(String(error)));
page.on('dialog', (dialog) => dialog.accept().catch(() => {}));

async function dismissPopups(rounds = 6) {
    for (let round = 0; round < rounds; round++) {
        const clear = await page.evaluate(() => {
            const dialog = document.querySelector('dialog[open]');
            if (!dialog) return true;
            const button = dialog.querySelector('.popup-button-ok, .popup-button-cancel, .popup-button-default, button');
            if (button) button.click();
            else dialog.close();
            return false;
        });
        if (clear) return;
        await page.waitForTimeout(200);
    }
}

console.log(`live ST test → ${url}`);

await page.goto(url, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.sorayaStore && document.querySelector('#send_but'), null, { timeout: 90000 });
check('SillyTavern loaded', true);
await dismissPopups();

await page.evaluate(() => window.sorayaStore.open());
await page.waitForSelector('.soraya-card, .ton-store-card', { timeout: 45000 });
const cards = await page.locator('.soraya-card, .ton-store-card').count();
check('catalog renders cards', cards > 0, `${cards} cards`);

const title = await page.locator('#soraya-title').textContent();
check('store title', (title || '').includes('صندوقچه ثریا'), title || '');

const syncButton = page.locator('[data-action="sync"]');
const settingsButton = page.locator('[data-action="settings"]');
const lockedMode = (await syncButton.count()) === 0;
check('cloud settings hidden from users', lockedMode && (await settingsButton.count()) === 0,
    lockedMode ? '' : 'settings/sync entry still visible');

if (!lockedMode) {
    await syncButton.click();
    await page.waitForSelector('.soraya-sync-status, .ton-store-sync-status', { timeout: 15000 });
    check('sync sheet opens', true);

    const endpointField = page.locator('.soraya-sheet-form input[type="url"], .ton-store-sheet-form input[type="url"]');
    const endpoint = (await endpointField.count())
        ? await endpointField.inputValue()
        : await page.evaluate(() => window.sorayaStore?.sync?.settings?.endpoint || '');
    check('endpoint configured', endpoint.startsWith('https://'), endpoint);

    await page.getByRole('button', { name: 'آزمایش اتصال' }).click();
    await page.waitForFunction(
        () => (document.querySelector('.soraya-sync-progress, .ton-store-sync-progress')?.textContent || '').includes('اتصال برقرار است'),
        null,
        { timeout: 45000 },
    ).catch(() => {});
    const progress = (await page.locator('.soraya-sync-progress, .ton-store-sync-progress').textContent()) || '';
    check('edge ping succeeds', progress.includes('اتصال برقرار است'), progress);

    if (push) {
        await page.getByRole('button', { name: 'فرستادن همه' }).click();
        await page.waitForFunction(
            () => /فرستاده شد|از قبل همگام|خطا/.test(document.querySelector('.soraya-sync-progress, .ton-store-sync-progress')?.textContent || ''),
            null,
            { timeout: 120000 },
        ).catch(() => {});
        const summary = (await page.locator('.soraya-sync-progress, .ton-store-sync-progress').textContent()) || '';
        check('push all completes', /فرستاده شد|از قبل همگام/.test(summary), summary);
        const passwordField = page.locator('.soraya-sheet-form input[type="password"], .ton-store-sheet-form input[type="password"]');
        const token = (await passwordField.count())
            ? await passwordField.inputValue()
            : await page.evaluate(() => window.sorayaStore?.sync?.settings?.token || '');
        const remote = await fetch(`${endpoint}/v1/manifest?prefix=chats`, {
            headers: { authorization: `Bearer ${token}` },
        }).then((response) => response.json()).catch(() => ({ objects: [] }));
        check('manifest lists uploaded chats', (remote.objects || []).length > 0, `${(remote.objects || []).length} objects`);
    }
}

await page.screenshot({ path: shot, fullPage: false }).catch(() => {});
check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));

await browser.close();
console.log(`\n${passed} passed, ${failed} failed`);
console.log(`screenshot: ${shot}`);
process.exit(failed ? 1 : 0);
