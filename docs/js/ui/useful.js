// "Good for: farms and the public mood." Kinds only, never figures: how much it is worth is for the player to find out.
import { h } from './dom.js';
import { useful } from '../engine/useful.js';
import { listing, tr } from '../engine/language.js';

/** names: what the figures are called in this chapter. done: how many steps have been taken, if it should be said that the last one counts most. */
export function goodFor(c, work, names, done = null) {
  const steps = work.steps ?? 3; const x = useful({ ...work, steps });
  const say = (key, paths) => {
    if (!paths.length) return null;
    const of = (head) => paths.filter((p) => p.startsWith(head)).map((p) => p.slice(head.length));
    const ties = of('rel.').map((id) => c.countries[id].name); const lower = (t) => (/^\p{Lu}\p{Ll}/u.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
    const list = [...paths.filter((p) => !p.includes('.')).map((p) => lower(names[p])), ...(ties.length ? [tr('useful.ties', { list: listing(ties) })] : []),
      ...of('mood.').concat(of('bloc.')).map((id) => id === 'latgale' ? c.scenario.blocs[id].name : lower(c.scenario.pillars?.[id]?.name ?? c.scenario.blocs[id].short))];
    return tr(`useful.${key}`, { list: list.join(', ') }); // some of the names have an “and” of their own
  };
  return h('p', { class: 'small use-of' }, [say('main', x.main), say('also', x.also), say('harms', x.harms), x.last && done !== null && tr('useful.last')].filter(Boolean).join(' '));
}
