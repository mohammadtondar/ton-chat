#!/usr/bin/env node
/** Minimal static file server for preview.html and QA runs. */

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const root = path.resolve(here, '..');
const port = Number(process.argv[2] || 4310);

const TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
};

createServer(async (req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://local').pathname);
    const target = path.join(root, urlPath === '/' ? 'preview.html' : urlPath);
    if (!target.startsWith(root)) {
        res.writeHead(403);
        res.end();
        return;
    }
    try {
        await stat(target);
        const body = await readFile(target);
        res.writeHead(200, { 'content-type': TYPES[path.extname(target)] || 'application/octet-stream' });
        res.end(body);
    } catch {
        res.writeHead(404);
        res.end('not found');
    }
}).listen(port, '127.0.0.1', () => console.log(`static server on http://127.0.0.1:${port}`));
