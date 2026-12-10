#!/usr/bin/env node
/**
 * Builds catalog.json for صندوقچه ثریا and (optionally) uploads it to ArvanCloud
 * Object Storage.
 *
 *   node build-catalog.mjs --src ../sample --out ../dist
 *   node build-catalog.mjs --src ../sample --out ../dist --upload
 *
 * Env (or --env-file, .dev.vars style):
 *   ARVAN_ACCESS_KEY / ARVANCLOUD_ACCESS_KEY
 *   ARVAN_SECRET_KEY / ARVANCLOUD_SECRET_KEY
 *   ARVAN_REGION (default ir-thr-at1)
 *   ARVAN_BUCKET (default soraya)
 *   ARVAN_S3_ENDPOINT (default https://s3.<region>.arvanstorage.ir)
 */

import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { inflateSync } from 'node:zlib';

const CARD_EXT = new Set(['.png', '.json']);
const CONTENT_TYPES = {
    '.png': 'image/png',
    '.json': 'application/json; charset=utf-8',
    '.charx': 'application/zip',
};

function parseArgs(argv) {
    const out = {};
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (!arg.startsWith('--')) continue;
        const [key, inline] = arg.slice(2).split('=');
        if (inline !== undefined) out[key] = inline;
        else if (argv[i + 1] && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
        else out[key] = true;
    }
    return out;
}

async function loadEnvFile(file) {
    try {
        const text = await readFile(file, 'utf8');
        for (const line of text.split(/\r?\n/)) {
            const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*?)\s*$/);
            if (!match) continue;
            const value = match[2].replace(/^["']|["']$/g, '');
            if (!(match[1] in process.env)) process.env[match[1]] = value;
        }
        return true;
    } catch {
        return false;
    }
}

function env(...names) {
    for (const name of names) {
        if (process.env[name]) return process.env[name];
    }
    return '';
}

function sha256(buffer) {
    return createHash('sha256').update(buffer).digest('hex');
}

function pngTextChunks(buffer) {
    if (buffer.length < 8 || buffer.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG file');
    const texts = {};
    let offset = 8;
    while (offset + 8 <= buffer.length) {
        const length = buffer.readUInt32BE(offset);
        const type = buffer.toString('ascii', offset + 4, offset + 8);
        const data = buffer.subarray(offset + 8, offset + 8 + length);
        if (type === 'tEXt') {
            const zero = data.indexOf(0);
            if (zero > 0) texts[data.toString('latin1', 0, zero)] = data.toString('latin1', zero + 1);
        } else if (type === 'iTXt') {
            const parts = [];
            let start = 0;
            for (let i = 0; i < data.length && parts.length < 5; i++) {
                if (data[i] === 0) {
                    parts.push(data.subarray(start, i));
                    start = i + 1;
                }
            }
            const keyword = parts[0]?.toString('latin1');
            if (keyword) {
                const compressed = parts[1]?.[0] === 1;
                const rest = data.subarray(start);
                texts[keyword] = compressed ? inflateSync(rest).toString('utf8') : rest.toString('utf8');
            }
        }
        offset += 12 + length;
    }
    return texts;
}

function parseCharacterCard(buffer, filename) {
    const ext = path.extname(filename).toLowerCase();
    let raw;
    if (ext === '.png') {
        const chunks = pngTextChunks(buffer);
        const encoded = chunks.chara || chunks.ccv3;
        if (!encoded) throw new Error('PNG has no "chara" metadata (is it a character card?)');
        raw = JSON.parse(Buffer.from(encoded, 'base64').toString('utf8'));
    } else if (ext === '.json') {
        raw = JSON.parse(buffer.toString('utf8'));
    } else {
        throw new Error(`unsupported card format: ${ext}`);
    }

    const data = raw?.data && raw?.spec ? raw.data : raw;
    return {
        name: String(data?.name || path.parse(filename).name),
        description: String(data?.description || ''),
        creator: String(data?.creator || ''),
        version: String(data?.character_version || ''),
        tags: Array.isArray(data?.tags) ? data.tags.map(String) : [],
        extensions: data?.extensions && typeof data.extensions === 'object' ? data.extensions : {},
    };
}

function parseWorld(buffer, filename) {
    const json = JSON.parse(buffer.toString('utf8'));
    if (!json || typeof json.entries !== 'object') throw new Error('world file needs an "entries" object');
    return { entries: Object.keys(json.entries).length };
}

function asciiSlug(value) {
    return String(value || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48);
}

function makeId({ explicit, name, hash }) {
    return asciiSlug(explicit) || asciiSlug(name) || `card-${hash.slice(0, 8)}`;
}

async function readMeta(dir, base) {
    try {
        return JSON.parse(await readFile(path.join(dir, `${base}.meta.json`), 'utf8'));
    } catch {
        return {};
    }
}

async function listFiles(dir) {
    try {
        return (await readdir(dir, { withFileTypes: true })).filter((entry) => entry.isFile()).map((entry) => entry.name);
    } catch {
        return [];
    }
}

async function buildCatalog({ src, out, log }) {
    const charactersDir = path.join(src, 'characters');
    const worldsDir = path.join(src, 'worlds');
    const distCharacters = path.join(out, 'characters');
    const distWorlds = path.join(out, 'worlds');

    await rm(out, { recursive: true, force: true });
    await mkdir(distCharacters, { recursive: true });
    await mkdir(distWorlds, { recursive: true });

    const characters = [];
    const worlds = [];
    const ids = new Set();

    for (const filename of (await listFiles(charactersDir)).sort()) {
        const ext = path.extname(filename).toLowerCase();
        if (filename.endsWith('.meta.json') || !CARD_EXT.has(ext)) continue;
        const sourcePath = path.join(charactersDir, filename);
        const buffer = await readFile(sourcePath);
        const meta = await readMeta(charactersDir, path.parse(filename).name);

        let card;
        try {
            card = parseCharacterCard(buffer, filename);
        } catch (error) {
            log(`  ! skip ${filename}: ${error.message}`);
            continue;
        }

        const soraya = card.extensions?.soraya && typeof card.extensions.soraya === 'object' ? card.extensions.soraya : {};
        const hash = sha256(buffer);
        const id = makeId({ explicit: meta.id || soraya.id, name: meta.name || card.name, hash });
        if (ids.has(id)) throw new Error(`duplicate id "${id}" — set extensions.soraya.id or a .meta.json id`);
        ids.add(id);

        const targetName = `${id}${ext}`;
        await copyFile(sourcePath, path.join(distCharacters, targetName));

        characters.push({
            id,
            name: String(meta.name || card.name),
            tagline: String(meta.tagline || soraya.tagline || ''),
            description: String(meta.description || card.description || ''),
            creator: String(meta.creator || card.creator || ''),
            version: String(meta.version || card.version || ''),
            tags: Array.isArray(meta.tags) ? meta.tags.map(String) : card.tags,
            file: `characters/${targetName}`,
            format: ext.slice(1),
            thumbnail: meta.thumbnail ? String(meta.thumbnail) : `characters/${targetName}`,
            bytes: buffer.length,
            sha256: hash,
        });
        log(`  + character ${id} (${buffer.length} bytes)`);
    }

    for (const filename of (await listFiles(worldsDir)).sort()) {
        if (filename.endsWith('.meta.json') || path.extname(filename).toLowerCase() !== '.json') continue;
        const sourcePath = path.join(worldsDir, filename);
        const buffer = await readFile(sourcePath);
        const meta = await readMeta(worldsDir, path.parse(filename).name);

        let world;
        try {
            world = parseWorld(buffer, filename);
        } catch (error) {
            log(`  ! skip ${filename}: ${error.message}`);
            continue;
        }

        const hash = sha256(buffer);
        const id = makeId({ explicit: meta.id, name: meta.name || path.parse(filename).name, hash });
        if (ids.has(id)) throw new Error(`duplicate id "${id}"`);
        ids.add(id);

        const targetName = `${id}.json`;
        await copyFile(sourcePath, path.join(distWorlds, targetName));

        worlds.push({
            id,
            name: String(meta.name || path.parse(filename).name),
            tagline: String(meta.tagline || ''),
            description: String(meta.description || ''),
            creator: String(meta.creator || ''),
            version: String(meta.version || ''),
            tags: Array.isArray(meta.tags) ? meta.tags.map(String) : [],
            entries: world.entries,
            file: `worlds/${targetName}`,
            format: 'json',
            thumbnail: meta.thumbnail ? String(meta.thumbnail) : '',
            bytes: buffer.length,
            sha256: hash,
        });
        log(`  + world ${id} (${world.entries} entries)`);
    }

    const catalog = {
        schema: 1,
        generator: 'soraya-store/build-catalog',
        updated: new Date().toISOString(),
        characters,
        worlds,
    };
    await writeFile(path.join(out, 'catalog.json'), `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
    return catalog;
}

async function walk(dir, base = dir) {
    const entries = await readdir(dir, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) files.push(...(await walk(full, base)));
        else files.push(path.relative(base, full).split(path.sep).join('/'));
    }
    return files;
}

async function upload({ out, bucket, prefix, region, endpoint, accessKey, secretKey, acl, corsOrigins, createBucket, log }) {
    const { S3Client, PutObjectCommand, PutBucketCorsCommand, CreateBucketCommand, HeadBucketCommand } = await import('@aws-sdk/client-s3');
    const client = new S3Client({
        region,
        endpoint,
        forcePathStyle: true,
        credentials: { accessKeyId: accessKey, secretAccessKey: secretKey },
    });

    if (createBucket) {
        try {
            await client.send(new HeadBucketCommand({ Bucket: bucket }));
        } catch {
            await client.send(new CreateBucketCommand({ Bucket: bucket }));
            log(`created bucket ${bucket}`);
        }
    }

    const files = (await walk(out)).sort((a, b) => (a === 'catalog.json' ? 1 : b === 'catalog.json' ? -1 : a.localeCompare(b)));
    for (const relative of files) {
        const full = path.join(out, relative);
        const body = await readFile(full);
        const ext = path.extname(relative).toLowerCase();
        const key = `${prefix}${relative}`;
        await client.send(new PutObjectCommand({
            Bucket: bucket,
            Key: key,
            Body: body,
            ContentType: CONTENT_TYPES[ext] || 'application/octet-stream',
            CacheControl: relative === 'catalog.json' ? 'public, max-age=300' : 'public, max-age=3600',
            ACL: acl,
        }));
        log(`  ↑ ${key} (${body.length} bytes)`);
    }

    if (corsOrigins.length) {
        await client.send(new PutBucketCorsCommand({
            Bucket: bucket,
            CORSConfiguration: {
                CORSRules: [{
                    AllowedOrigins: corsOrigins,
                            AllowedMethods: ['GET', 'HEAD', 'PUT'],
                    AllowedHeaders: ['*'],
                    ExposeHeaders: ['ETag', 'Content-Length', 'Content-Type'],
                    MaxAgeSeconds: 3600,
                }],
            },
        }));
        log(`  CORS → ${corsOrigins.join(', ')}`);
    }
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const log = (line) => console.log(line);

    if (args['env-file']) {
        if (!(await loadEnvFile(args['env-file']))) throw new Error(`env file not found: ${args['env-file']}`);
    } else {
        await loadEnvFile('.dev.vars');
    }

    const src = path.resolve(args.src || 'sample');
    const out = path.resolve(args.out || 'dist');
    const region = args.region || env('ARVAN_REGION') || 'ir-thr-at1';
    const bucket = args.bucket || env('ARVAN_BUCKET') || 'soraya';
    let prefix = String(args.prefix ?? '').replace(/^\/+/, '');
    if (prefix && !prefix.endsWith('/')) prefix += '/';
    const endpoint = args.endpoint || env('ARVAN_S3_ENDPOINT') || `https://s3.${region}.arvanstorage.ir`;

    log(`source: ${src}`);
    const catalog = await buildCatalog({ src, out, log });
    log(`catalog: ${path.join(out, 'catalog.json')} (${catalog.characters.length} characters, ${catalog.worlds.length} worlds)`);

    if (!args.upload) {
        log('dry run — pass --upload to push to ArvanCloud Object Storage');
        return;
    }

    const accessKey = env('ARVAN_ACCESS_KEY', 'ARVANCLOUD_ACCESS_KEY', 'AWS_ACCESS_KEY_ID');
    const secretKey = env('ARVAN_SECRET_KEY', 'ARVANCLOUD_SECRET_KEY', 'AWS_SECRET_ACCESS_KEY');
    if (!accessKey || !secretKey) throw new Error('missing ARVAN_ACCESS_KEY / ARVAN_SECRET_KEY (or --env-file)');

    const corsOrigins = args.cors === undefined ? [] : String(args.cors).split(',').map((value) => value.trim()).filter(Boolean);
    await upload({
        out,
        bucket,
        prefix,
        region,
        endpoint,
        accessKey,
        secretKey,
        acl: args.acl || 'public-read',
        corsOrigins,
        createBucket: Boolean(args['create-bucket']),
        log,
    });

    const catalogUrl = `${endpoint.replace(/\/+$/, '')}/${bucket}/${prefix}catalog.json`;
    log(`done → ${catalogUrl}`);
}

main().catch((error) => {
    console.error(`\n✖ ${error.message}`);
    process.exitCode = 1;
});
