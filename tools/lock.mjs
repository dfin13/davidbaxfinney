// Lock build/portal.html with the family password and write public/portal.bin.
//
//   node tools/lock.mjs            asks for the password (typed twice, not shown)
//   PORTAL_PASSWORD=... node tools/lock.mjs   for scripted runs
//
// File layout: "FP1" + 16 byte salt + 12 byte nonce + AES-256-GCM(gzip(html)).
// The key is PBKDF2-SHA256 of the password, 600,000 rounds. public/index.html
// reads the same layout, so change both together.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { webcrypto as crypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const at = p => fileURLToPath(new URL(p, import.meta.url));
const ROUNDS = 600000;

function ask(label) {
  return new Promise(done => {
    process.stdout.write(label);
    const inp = process.stdin; let s = '';
    inp.setRawMode(true); inp.resume(); inp.setEncoding('utf8');
    const on = ch => {
      for (const c of ch) {
        if (c === '\r' || c === '\n') { inp.setRawMode(false); inp.pause(); inp.off('data', on); process.stdout.write('\n'); return done(s); }
        if (c === '\u0003') process.exit(1);
        if (c === '\u007f') s = s.slice(0, -1); else s += c;
      }
    };
    inp.on('data', on);
  });
}

let pw = process.env.PORTAL_PASSWORD;
if (!pw) {
  pw = await ask('Family password: ');
  if (pw !== await ask('Again: ')) { console.error('The two did not match.'); process.exit(1); }
}
if (pw.length < 12) { console.error('Use at least 12 characters: the locked file is public, so a short password can be guessed.'); process.exit(1); }

const html = readFileSync(at('../build/portal.html'));
const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ROUNDS, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, gzipSync(html, { level: 9 })));
writeFileSync(at('../public/portal.bin'), Buffer.concat([Buffer.from('FP1'), salt, iv, ct]));
console.log(`Locked ${html.length} bytes into public/portal.bin (${ct.length + 31} bytes).`);
