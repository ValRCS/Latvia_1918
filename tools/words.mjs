// What a translation still owes the English.
//   node tools/words.mjs            what is missing, or has no counterpart
//   node tools/words.mjs <commit>   also: which English sentences were changed since that commit while their translation was not
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { LANGUAGES } from '../docs/js/engine/language.js';

const root = new URL('../docs/data/lang/', import.meta.url);
const list = (dir) => readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? list(`${dir}${f.name}/`) : [`${dir}${f.name}`]));
/** Every sentence of a file by its place: events.june16.options.0.label */
const flat = (x, at = '', out = new Map()) => { if (typeof x === 'string') { if (/\p{L}/u.test(x)) out.set(at, x); } else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) flat(y, `${at}${at && '.'}${y?.id ?? k}`, out); return out; };
const now = (path) => flat(JSON.parse(readFileSync(new URL(path, root), 'utf8')));
const then = (commit, path) => { try { return flat(JSON.parse(execFileSync('git', ['show', `${commit}:docs/data/lang/${path}`], { cwd: new URL('..', import.meta.url), encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }))); } catch { return null; } };

const [commit] = process.argv.slice(2); let owed = 0;
for (const code of LANGUAGES.filter((x) => x !== 'en')) for (const path of list('en/')) {
  const own = path.replace(/^en/, code); const en = now(path); let tr; try { tr = now(own); } catch { console.log(`${own}: the file is missing`); owed += en.size; continue; }
  const tell = (what, k, more = '') => { owed++; console.log(`${own} ${k}: ${what}\n    ${en.get(k) ?? ''}${more}`); };
  for (const k of en.keys()) if (!tr.has(k)) tell('missing', k);
  if (!commit) continue;
  const enWas = then(commit, path); const trWas = then(commit, own); if (!enWas || !trWas) continue;
  for (const [k, text] of en) if (enWas.has(k) && enWas.get(k) !== text && trWas.get(k) === tr.get(k)) tell('the English was changed', k, `\n    was: ${enWas.get(k)}\n    ${code}: ${tr.get(k)}`);
}
console.log(owed ? `${owed} to do` : 'Nothing is owed.');
