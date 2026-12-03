// Family corrections sent through the archive's "Add or correct" button, read with the owner's own sign-in.
//
//   FAMILY_LOGIN=login:password node tools/submissions.mjs list [new|drafted|applied|declined|all]
//   FAMILY_LOGIN=login:password node tools/submissions.mjs mark <status> <id> [<id> ...]
//
// list prints JSON ({items:[{id, person, about, kind, message, files, status, created}]}); only the owner's session
// gets anything back (public.owner_submissions). mark sets drafted, applied or declined. Nothing else is changed.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = p => fileURLToPath(new URL(p, import.meta.url));
const plain = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
import { homedir } from 'node:os';
const saved = (() => { try { return readFileSync(homedir() + '/.config/davidbaxfinney/owner_login', 'utf8').trim(); } catch { return ''; } })();
const [user, pass] = (process.env.FAMILY_LOGIN || saved).split(':');  // FAMILY_LOGIN, or the owner's login kept in a private file on this Mac
const [cmd, ...rest] = process.argv.slice(2);
if (!user || !pass || !['list', 'mark'].includes(cmd)) {
  console.error('Usage: FAMILY_LOGIN=login:password node tools/submissions.mjs list [status] | mark <status> <id>...');
  process.exit(1);
}
const cfg = JSON.parse(readFileSync(at('../public/site.json')));
const call = async (name, body) => (await fetch(`${cfg.api}/rest/v1/rpc/${name}`, {
  method: 'POST', headers: { apikey: cfg.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
})).json();
const s = await call('sign_in', { p_user: plain(user), p_pass: plain(pass) });
if (!s.ok || !s.token) { console.error('Sign-in failed.'); process.exit(1); }
if (cmd === 'list') {
  const st = rest[0] || 'new';
  const r = await call('owner_submissions', { p_token: s.token, p_status: st === 'all' ? null : st });
  if (!r.ok) { console.error('Not the owner, or signed out.'); process.exit(1); }
  console.log(JSON.stringify({ items: r.items }, null, 1));
} else {
  const [status, ...ids] = rest;
  const r = await call('set_submission_status', { p_token: s.token, p_ids: ids, p_status: status });
  if (!r.ok) { console.error('Could not mark:', r.why || 'not the owner'); process.exit(1); }
  console.log(`Marked ${r.updated} as ${status}.`);
}
