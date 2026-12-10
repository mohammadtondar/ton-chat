#!/usr/bin/env node
/**
 * Functional + layout QA for preview.html (no SillyTavern needed).
 *
 *   npm i --prefix %TEMP%\pw playwright --no-save
 *   $env:PLAYWRIGHT_MODULE = "file:///C:/Users/TONDAR/AppData/Local/Temp/pw/node_modules/playwright/index.mjs"
 *   node qa-preview.mjs http://127.0.0.1:4310/preview.html
 */

import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const url = process.argv[2] || 'http://127.0.0.1:4310/preview.html';
const shots = path.resolve(process.argv[3] || '../.qa-shots');
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');

await mkdir(shots, { recursive: true });

const results = [];
const check = (name, ok, detail = '') => {
    results.push({ name, ok: Boolean(ok), detail });
    console.log(`${ok ? '✔' : '✖'} ${name}${detail ? ` — ${detail}` : ''}`);
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (error) => errors.push(String(error)));
page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
});

await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForSelector('.soraya-card', { timeout: 8000 });
await page.waitForTimeout(400);

const layout = await page.evaluate(() => {
    const panel = document.querySelector('.soraya-panel');
    const grid = document.querySelector('.soraya-grid');
    const cards = [...grid.children];
    const box = panel.getBoundingClientRect();
    const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length;
    const images = [...document.querySelectorAll('.soraya-card img')];
    return {
        viewport: { w: innerWidth, h: innerHeight },
        overflowX: document.documentElement.scrollWidth - innerWidth,
        panel: { x: box.x, y: box.y, w: box.width, h: box.height },
        panelFits: box.x >= 0 && box.y >= 0 && box.right <= innerWidth + 0.5 && box.bottom <= innerHeight + 0.5,
        cards: cards.length,
        columns,
        cardWidth: cards[0]?.getBoundingClientRect().width ?? 0,
        coverRatio: (() => {
            const cover = cards[0]?.querySelector('.soraya-cover')?.getBoundingClientRect();
            return cover ? +(cover.width / cover.height).toFixed(3) : 0;
        })(),
        imagesLoaded: images.filter((img) => img.complete && img.naturalWidth > 0).length,
        imagesTotal: images.length,
        fonts: getComputedStyle(document.querySelector('.soraya-app')).fontFamily,
        theme: document.querySelector('.soraya-app').dataset.theme,
        bodyLocked: document.body.classList.contains('soraya-lock'),
        activeTab: document.querySelector('.soraya-tabs .is-active')?.dataset.tab,
        status: document.querySelector('.soraya-status')?.textContent,
    };
});

check('panel fits viewport', layout.panelFits, JSON.stringify(layout.panel));
check('no horizontal overflow', layout.overflowX <= 0, `overflow=${layout.overflowX}px`);
check('6 character cards', layout.cards === 6, `cards=${layout.cards}`);
check('multi-column grid', layout.columns >= 4, `columns=${layout.columns}`);
check('card width in range', layout.cardWidth > 150 && layout.cardWidth < 320, `${layout.cardWidth.toFixed(1)}px`);
check('cover keeps 3:4 ratio', Math.abs(layout.coverRatio - 0.75) < 0.02, `ratio=${layout.coverRatio}`);
check('avatars rendered', layout.imagesLoaded === layout.imagesTotal && layout.imagesTotal > 0, `${layout.imagesLoaded}/${layout.imagesTotal}`);
check('body scroll locked while open', layout.bodyLocked);
check('characters tab active', layout.activeTab === 'characters');
check('status shows counts', /کاراکتر/.test(layout.status || ''), layout.status);

await page.screenshot({ path: path.join(shots, 'desktop-night.png') });

await page.click('[data-tab="worlds"]');
await page.waitForTimeout(250);
const worlds = await page.evaluate(() => ({
    cards: document.querySelectorAll('.soraya-card').length,
    kind: document.querySelector('.soraya-card')?.dataset.kind,
}));
check('worlds tab shows 3 worlds', worlds.cards === 3 && worlds.kind === 'world', JSON.stringify(worlds));

await page.click('[data-tab="characters"]');
await page.fill('.soraya-search input', 'کیان');
await page.waitForTimeout(300);
const filtered = await page.evaluate(() => document.querySelectorAll('.soraya-card').length);
check('search filters to one card', filtered === 1, `cards=${filtered}`);

await page.fill('.soraya-search input', '');
await page.waitForTimeout(300);

await page.click('.soraya-card-more');
await page.waitForTimeout(350);
const sheet = await page.evaluate(() => {
    const el = document.querySelector('.soraya-sheet');
    return {
        open: !el.hidden && el.classList.contains('is-open'),
        hasDescription: Boolean(document.querySelector('.soraya-sheet-description')?.textContent?.trim()),
        hasPrimary: Boolean(document.querySelector('.soraya-sheet-actions .soraya-btn-primary')),
        coverLoaded: (() => {
            const img = document.querySelector('.soraya-sheet-cover img');
            return Boolean(img && img.complete && img.naturalWidth > 0);
        })(),
    };
});
check('details sheet opens', sheet.open);
check('details has description + action', sheet.hasDescription && sheet.hasPrimary);
check('details cover loaded', sheet.coverLoaded);
await page.screenshot({ path: path.join(shots, 'desktop-details.png') });

await page.keyboard.press('Escape');
await page.waitForTimeout(250);
check('escape closes details', await page.evaluate(() => document.querySelector('.soraya-sheet').hidden));

await page.click('[data-action="settings"]');
await page.waitForTimeout(300);
const settings = await page.evaluate(() => ({
    open: !document.querySelector('.soraya-sheet').hidden,
    value: document.querySelector('.soraya-sheet-form input')?.value || '',
}));
check('settings sheet opens with catalog url', settings.open && settings.value.includes('preview-catalog.json'), settings.value);
await page.keyboard.press('Escape');
await page.waitForTimeout(200);

await page.click('[data-action="theme"]');
await page.waitForTimeout(300);
check('theme toggles to dawn', (await page.getAttribute('.soraya-app', 'data-theme')) === 'dawn');
await page.screenshot({ path: path.join(shots, 'desktop-dawn.png') });

const importBusy = await page.evaluate(async () => {
    const card = document.querySelector('.soraya-card');
    card.querySelector('.soraya-card-main').click();
    await new Promise((resolve) => setTimeout(resolve, 120));
    const busy = card.classList.contains('is-busy');
    await new Promise((resolve) => setTimeout(resolve, 1100));
    return { busy, cleared: !card.classList.contains('is-busy'), toasts: document.querySelectorAll('.soraya-toast').length };
});
check('card click shows busy state', importBusy.busy);
check('busy clears and toast appears', importBusy.cleared && importBusy.toasts > 0, JSON.stringify(importBusy));

await page.click('[data-action="sync"]');
await page.waitForTimeout(350);
const syncSheet = await page.evaluate(() => {
    const panel = document.querySelector('.soraya-sheet-panel');
    const inputs = [...panel.querySelectorAll('input')];
    return {
        open: document.querySelector('.soraya-sheet').classList.contains('is-open'),
        title: panel.querySelector('h2')?.textContent || '',
        fields: inputs.map((input) => input.type),
        endpoint: inputs.find((input) => input.type === 'url')?.value || '',
        toggles: panel.querySelectorAll('.soraya-toggle').length,
        buttons: [...panel.querySelectorAll('.soraya-sheet-actions button')].map((button) => button.textContent.trim()),
        overflow: panel.scrollWidth - panel.clientWidth,
    };
});
check('sync sheet opens', syncSheet.open && syncSheet.title.includes('همگام'), JSON.stringify(syncSheet.title));
check('sync sheet has endpoint/token/user/device fields', syncSheet.fields.filter((type) => type === 'text').length >= 2 && syncSheet.fields.includes('url') && syncSheet.fields.includes('password'), JSON.stringify(syncSheet.fields));
check('sync sheet keeps saved endpoint', syncSheet.endpoint === 'https://sync.example.ir', syncSheet.endpoint);
check('sync sheet has two toggles', syncSheet.toggles === 2, String(syncSheet.toggles));
check('sync sheet actions present', syncSheet.buttons.length === 5, JSON.stringify(syncSheet.buttons));
check('sync sheet has no horizontal overflow', syncSheet.overflow <= 0, `overflow=${syncSheet.overflow}px`);
await page.screenshot({ path: path.join(shots, 'desktop-sync.png') });

const syncRun = await page.evaluate(async () => {
    const button = [...document.querySelectorAll('.soraya-sheet-panel button')].find((item) => item.textContent.includes('همگام‌سازی اکنون'));
    button.click();
    await new Promise((resolve) => setTimeout(resolve, 900));
    return document.querySelector('.soraya-sync-progress')?.textContent || '';
});
check('sync run reports a summary', syncRun.includes('فرستاده') || syncRun.includes('دریافت'), syncRun);

await page.keyboard.press('Escape');
await page.waitForTimeout(300);

await page.keyboard.press('Escape');
await page.waitForTimeout(400);
check('escape closes store', await page.evaluate(() => document.querySelector('.soraya-app').hidden));

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await mobile.goto(url, { waitUntil: 'networkidle' });
await mobile.waitForSelector('.soraya-card');
await mobile.waitForTimeout(400);
const mobileLayout = await mobile.evaluate(() => {
    const grid = document.querySelector('.soraya-grid');
    const panel = document.querySelector('.soraya-panel').getBoundingClientRect();
    return {
        overflowX: document.documentElement.scrollWidth - innerWidth,
        columns: getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length,
        panelFull: Math.abs(panel.width - innerWidth) < 1 && Math.abs(panel.height - innerHeight) < 1,
        cardWidth: document.querySelector('.soraya-card').getBoundingClientRect().width,
    };
});
check('mobile: no horizontal overflow', mobileLayout.overflowX <= 0, `overflow=${mobileLayout.overflowX}px`);
check('mobile: 2 columns', mobileLayout.columns === 2, `columns=${mobileLayout.columns}`);
check('mobile: panel is full screen', mobileLayout.panelFull);
await mobile.screenshot({ path: path.join(shots, 'mobile-night.png') });

check('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));

await browser.close();

const failed = results.filter((result) => !result.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed — screenshots in ${shots}`);
process.exitCode = failed.length ? 1 : 0;
