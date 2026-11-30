// Lock one person's private results with a key kept on this Mac (no sign-in needed).
//
//   node tools/lockfor.mjs /path/to/key.json /path/to/results.json
//
// key.json holds {person, key, file}; the same key sits in private.personal for that person,
// so only their own sign-in receives it. Writes public/<file>: "FP2" + 12 byte nonce + AES-256-GCM(gzip(json)).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { webcrypto as crypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const [kp, src] = process.argv.slice(2);
if (!kp || !src) { console.error('Usage: node tools/lockfor.mjs key.json results.json'); process.exit(1); }
const k = JSON.parse(readFileSync(kp));
const data = readFileSync(src);
JSON.parse(data);                                   // refuse to lock anything that is not valid JSON
const iv = crypto.getRandomValues(new Uint8Array(12));
const key = await crypto.subtle.importKey('raw', Buffer.from(k.key, 'base64'), 'AES-GCM', false, ['encrypt']);
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, gzipSync(data, { level: 9 })));
const out = fileURLToPath(new URL('../public/' + k.file, import.meta.url));
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, Buffer.concat([Buffer.from('FP2'), iv, ct]));
console.log(`Locked ${data.length} bytes for ${k.person} into public/${k.file}.`);
