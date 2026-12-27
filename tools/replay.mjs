// Is a saved campaign complete and honest? Plays it again from its file, under the rules that are in it, and compares.
//   node tools/replay.mjs campaign.json …
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { readContent, speakNode } from './content-node.mjs';
import { readText, ruleset, chapterOf } from '../docs/js/ui/save.js';
import { facts, replay, same } from '../docs/js/engine/replay.js';

let bad = 0;
for (const file of process.argv.slice(2)) {
  const s = readText(readFileSync(file, 'utf8'));
  if (!s) { console.log(`${file}: not a campaign`); bad++; continue; }
  speakNode(s.tongue ?? 'en'); // as it was last printed
  const now = readContent(chapterOf(s));
  const contentFor = (print) => { if (print === now.print) return now; const kept = ruleset(print); if (!kept) throw new Error(`The rules ${print} are not in the file.`); return readContent(chapterOf(s), kept); };
  try {
    const x = replay(s, contentFor); const a = facts(s); const b = facts(x);
    const at = a.turns.findIndex((p, i) => p !== b.turns[i]);
    const good = same(x, s);
    const words = good && isDeepStrictEqual(JSON.parse(JSON.stringify(x.papers ?? [])), s.papers ?? []);
    console.log(`${file}: ${good ? `the same campaign, ${s.log.length} commands, ${s.history.length} turns${words ? ', word for word' : '. Some texts have changed since'}` : `differs${at < 0 ? ' at the end' : ` from turn ${at + 1}`}`}`);
    if (!good) bad++;
  } catch (e) { console.log(`${file}: ${e.message}`); bad++; }
}
process.exit(bad ? 1 : 0);
