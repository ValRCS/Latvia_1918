// Rules that arrive with a saved campaign are looked at before they are used: everything they refer to has to
// exist in this engine. They are data and cannot do anything by themselves, but a missing piece would stop the game.
const OPERATORS = ['==', '!=', '>', '<', '>=', '<=', 'in'];
const isObject = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

/** c: content assembled with these rules. lang: the language of the chapter. Returns what is wrong, as sentences. */
export function faults(c, lang) {
  const out = [];
  const say = (where, what) => { if (out.length < 20) out.push(`${where}: ${what}`); };
  const path = (p, where) => { if (typeof p !== 'string' || !lang.knows(p)) say(where, `nothing is called ${p}`); };
  const cond = (x, where) => {
    if (x === undefined || x === null) return;
    if (!Array.isArray(x)) { if (!isObject(x)) say(where, 'not a condition'); else for (const y of [x.any ?? x.all ?? [x.not]].flat(1)) cond(y, where); return; }
    if (typeof x[0] !== 'string') { for (const y of x) cond(y, where); return; }
    path(x[0], where);
    if (!OPERATORS.includes(x[1])) say(where, `no operator ${x[1]}`);
  };
  const effects = (list, where) => {
    if (list === undefined) return;
    if (!Array.isArray(list)) { say(where, 'effects are not a list'); return; }
    for (const e of list) {
      if (!Array.isArray(e)) say(where, 'not an effect');
      else if (e[0] === 'fn') { if (!lang.isRegistered(e[1])) say(where, `no function ${e[1]}`); } else path(e[0] === '=' ? e[1] : e[0], where);
    }
  };
  const odds = (o, where) => {
    if (o === undefined || typeof o === 'number') return;
    if (!Number.isFinite(o?.base)) say(where, 'odds without a base');
    for (const m of o?.mods ?? []) path(m[0], where);
  };
  const item = (x, where) => {
    cond(x.if, where); cond(x.show, where); effects(x.effects, where); odds(x.odds, where);
    for (const y of [x.win, x.lose, ...(x.more ?? [])]) if (y) effects(y.effects, where);
    for (const v of x.variants ?? []) { cond(v.if, `${where}/${v.id}`); effects(v.effects, `${where}/${v.id}`); odds(v.odds, `${where}/${v.id}`); }
  };
  if (!Array.isArray(c.events) || !Array.isArray(c.actions) || !isObject(c.scenario) || !isObject(c.regions) || !isObject(c.countries) || !isObject(c.news)) return ['the rules are not complete'];
  for (const e of c.events) {
    const where = String(e?.id);
    if (!e?.id || !Array.isArray(e.window) || !e.window.every((m) => /^\d{4}-\d{2}$/.test(m)) || !Array.isArray(e.options) || !e.options.length) { say(where, 'not a dispatch'); continue; }
    item(e, where); odds(e.chance, where);
    for (const o of e.options) item(o, `${where}/${o.id}`);
  }
  for (const a of c.actions) { if (!a?.id || typeof a.group !== 'string') say(String(a?.id), 'not a decision'); else item(a, a.id); }
  for (const list of Object.values(c.news)) if (Array.isArray(list)) for (const x of list) cond(x?.if, `news ${x?.id ?? ''}`);
  return out;
}
