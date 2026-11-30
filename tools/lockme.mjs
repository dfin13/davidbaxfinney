// Lock one person's private results into the file only their sign-in can open.
//
//   FAMILY_LOGIN=login:password node tools/lockme.mjs /path/to/results.json
//
// Signs in as that person, receives their own key and file name, and writes
// public/<file>: "FP2" + 12 byte nonce + AES-256-GCM(gzip(json)). Nothing readable is kept here.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { webcrypto as crypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const at = p => fileURLToPath(new URL(p, import.meta.url));
const plain = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const [user, pass] = (process.env.FAMILY_LOGIN || '').split(':');
const src = process.argv[2];
if (!user || !pass || !src) { console.error('Usage: FAMILY_LOGIN=login:password node tools/lockme.mjs results.json'); process.exit(1); }
const data = readFileSync(src);
JSON.parse(data);                                   // refuse to lock anything that is not valid JSON
const cfg = JSON.parse(readFileSync(at('../public/site.json')));
const ans = await (await fetch(cfg.api + '/rest/v1/rpc/sign_in', {
  method: 'POST', headers: { apikey: cfg.key, 'Content-Type': 'application/json' },
  body: JSON.stringify({ p_user: plain(user), p_pass: plain(pass) }),
})).json();
if (!ans.ok || !ans.pkey) { console.error('No private key for this login.'); process.exit(1); }
const iv = crypto.getRandomValues(new Uint8Array(12));
const key = await crypto.subtle.importKey('raw', Buffer.from(ans.pkey, 'base64'), 'AES-GCM', false, ['encrypt']);
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, gzipSync(data, { level: 9 })));
const out = at('../public/' + ans.pfile);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, Buffer.concat([Buffer.from('FP2'), iv, ct]));
console.log(`Locked ${data.length} bytes for ${ans.person} into public/${ans.pfile}.`);
