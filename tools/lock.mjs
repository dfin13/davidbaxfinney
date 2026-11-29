// Lock build/portal.html into public/portal.bin.
//
//   node tools/lock.mjs                              asks for your own login and password
//   FAMILY_LOGIN=login:password node tools/lock.mjs  for scripted runs
//
// The key is never kept in this repository or on disk: it is handed out by the
// family's sign-in server (public/site.json) to anyone who signs in correctly.
// File layout: "FP2" + 12 byte nonce + AES-256-GCM(gzip(html)). public/index.html
// reads the same layout, so change both together.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { webcrypto as crypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';

const at = p => fileURLToPath(new URL(p, import.meta.url));
const plain = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

let [user, pass] = (process.env.FAMILY_LOGIN || '').split(':');
if (!user || !pass) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  user = await rl.question('Your login: ');
  pass = await rl.question('Your password: ');
  rl.close();
}
const cfg = JSON.parse(readFileSync(at('../public/site.json')));
const res = await fetch(cfg.api + '/rest/v1/rpc/sign_in', {
  method: 'POST', headers: { apikey: cfg.key, 'Content-Type': 'application/json' },
  body: JSON.stringify({ p_user: plain(user), p_pass: plain(pass) }),
});
const ans = await res.json();
if (!ans.ok) { console.error('Sign-in failed:', JSON.stringify(ans)); process.exit(1); }

const html = readFileSync(at('../build/portal.html'));
const iv = crypto.getRandomValues(new Uint8Array(12));
const key = await crypto.subtle.importKey('raw', Buffer.from(ans.key, 'base64'), 'AES-GCM', false, ['encrypt']);
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, gzipSync(html, { level: 9 })));
writeFileSync(at('../public/portal.bin'), Buffer.concat([Buffer.from('FP2'), iv, ct]));
console.log(`Locked ${html.length} bytes into public/portal.bin (${ct.length + 15} bytes).`);
