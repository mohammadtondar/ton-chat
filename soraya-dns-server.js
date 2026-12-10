// soraya-dns-server.js
// Dependency-free local DNS server for SillyTavern's "sorayachat.beta" domain.
// - Answers A/AAAA for sorayachat.beta with this PC's current LAN IPv4.
// - Forwards every other query to an upstream resolver (1.1.1.1 / 8.8.8.8) and relays the reply.
// - Binds to the LAN interface IP on UDP 53 (avoids conflict with shecan-nextdns on 127.0.0.1:53).
// - On startup (e.g. at logon before Wi-Fi is up) it retries the bind until the interface is ready.
// Run: node soraya-dns-server.js

'use strict';

const dgram = require('node:dgram');
const os = require('node:os');

const LOCAL_HOST = 'sorayachat.beta';
const LAN_PREFIX = '192.168.100.'; // subnet this PC lives on
const UPSTREAMS = ['1.1.1.1', '8.8.8.8'];
const LISTEN_PORT = 53;
const TTL = 60;
const RETRY_MS = 5000;

/** Find this machine's current LAN IPv4 (fallback to the known DHCP address). */
function getLanIPv4() {
    const families = os.networkInterfaces();
    for (const name of Object.keys(families)) {
        for (const info of families[name] || []) {
            if (info.family === 'IPv4' && !info.internal && info.address.startsWith(LAN_PREFIX)) {
                return info.address;
            }
        }
    }
    return LAN_PREFIX + '31';
}

/** Parse an uncompressed QNAME starting at offset. Returns { name, end }. */
function readQuestionName(buf, offset) {
    const labels = [];
    while (offset < buf.length) {
        const len = buf[offset];
        if (len === 0) {
            offset += 1;
            break;
        }
        if ((len & 0xc0) === 0xc0) {
            offset += 2;
            break;
        }
        labels.push(buf.slice(offset + 1, offset + 1 + len).toString('ascii'));
        offset += 1 + len;
    }
    return { name: labels.join('.').toLowerCase(), end: offset };
}

/** Build a response for the local host. `ipOrNull` -> include an A record when non-null. */
function buildLocalResponse(query, ipOrNull) {
    const id = query.readUInt16BE(0);
    const qflags = query.readUInt16BE(2);
    const opcode = (qflags >>> 11) & 0x1f;
    const rd = (qflags & 0x0100) ? 1 : 0;

    const { end } = readQuestionName(query, 12);
    const questionEnd = end + 4; // skip QTYPE + QCLASS
    const question = query.slice(12, questionEnd);

    const hasAnswer = !!ipOrNull;
    const answerLen = hasAnswer ? 4 + 6 + 4 + 4 : 0; // pointer(2)+type(2)+class(2)+ttl(4)+rdlen(2)+rdata(4)
    const resp = Buffer.alloc(12 + question.length + answerLen);

    let flags = 0x8000; // QR = 1
    flags |= opcode << 11;
    flags |= 0x0400; // AA = 1
    flags |= rd ? 0x0100 : 0; // RD echo
    flags |= 0x0080; // RA = 1
    flags |= 0; // RCODE = NOERROR

    resp.writeUInt16BE(id, 0);
    resp.writeUInt16BE(flags, 2);
    resp.writeUInt16BE(1, 4); // QDCOUNT
    resp.writeUInt16BE(hasAnswer ? 1 : 0, 6); // ANCOUNT
    resp.writeUInt16BE(0, 8); // NSCOUNT
    resp.writeUInt16BE(0, 10); // ARCOUNT
    question.copy(resp, 12);

    if (hasAnswer) {
        let p = 12 + question.length;
        resp.writeUInt16BE(0xc00c, p); p += 2; // NAME -> pointer to question offset 12
        resp.writeUInt16BE(1, p); p += 2;      // TYPE = A
        resp.writeUInt16BE(1, p); p += 2;      // CLASS = IN
        resp.writeUInt32BE(TTL, p); p += 4;    // TTL
        resp.writeUInt16BE(4, p); p += 2;      // RDLENGTH
        ipOrNull.split('.').forEach((o) => resp.writeUInt8(parseInt(o, 10) & 0xff, p++)); // RDATA
    }
    return resp;
}

/** Relay a non-local query to upstream and forward the answer back to the client. */
function forward(server, msg, rinfo) {
    let idx = 0;
    const attempt = () => {
        if (idx >= UPSTREAMS.length) {
            console.error(`forward failed for ${rinfo.address}`);
            return;
        }
        const up = UPSTREAMS[idx++];
        const client = dgram.createSocket('udp4');
        const timer = setTimeout(() => {
            client.close();
            attempt();
        }, 4000);
        client.once('message', (answer) => {
            clearTimeout(timer);
            server.send(answer, rinfo.port, rinfo.address, () => {});
            client.close();
        });
        client.once('error', () => {
            clearTimeout(timer);
            client.close();
            attempt();
        });
        client.send(msg, 0, msg.length, 53, up, (err) => {
            if (err) {
                clearTimeout(timer);
                client.close();
                attempt();
            }
        });
    };
    attempt();
}

/** Create + bind a fresh socket; on transient bind failure (interface not up yet) retry. */
function startServer() {
    const server = dgram.createSocket({ type: 'udp4', reuseAddr: true });

    server.on('message', (msg, rinfo) => {
        try {
            if (msg.length < 12) return;
            if (msg.readUInt16BE(4) < 1) return; // QDCOUNT

            const { name, end } = readQuestionName(msg, 12);
            const qtype = msg.readUInt16BE(end);

            if (name === LOCAL_HOST) {
                const ip = qtype === 1 ? getLanIPv4() : null;
                const resp = buildLocalResponse(msg, ip);
                server.send(resp, rinfo.port, rinfo.address, (err) => {
                    if (err) console.error('reply error:', err.message);
                });
                console.log(`[local] ${name} type=${qtype} -> ${ip || '(empty)'} (${rinfo.address})`);
                return;
            }
            forward(server, msg, rinfo);
        } catch (e) {
            console.error('parse error:', e.message);
        }
    });

    server.on('error', (err) => {
        console.error('server error:', err.code || err.message);
        try { server.close(); } catch (_) {}
        setTimeout(startServer, RETRY_MS);
    });

    const ip = getLanIPv4();
    try {
        server.bind(LISTEN_PORT, ip, () => {
            console.log(`Soraya local DNS listening on udp://${ip}:${LISTEN_PORT} (host=${LOCAL_HOST}, upstreams=${UPSTREAMS.join(',')})`);
        });
    } catch (e) {
        console.error('bind threw:', e.code || e.message);
        try { server.close(); } catch (_) {}
        setTimeout(startServer, RETRY_MS);
    }
}

startServer();
