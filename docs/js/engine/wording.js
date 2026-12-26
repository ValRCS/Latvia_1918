// Wording is kept apart from rules, so that it can be translated, or improved, without touching a number.
// data/<chapter>/ holds the rules. data/lang/<language>/<chapter>/ holds every sentence, in the same shape.

const isObject = (x) => !!x && typeof x === 'object';

/**
 * Lays the wording over the rules. Objects are joined by key, lists of things with an id by that id,
 * and other lists by position. What exists only in the wording is simply taken over.
 */
export function overlay(rules, words) {
  if (words === undefined) return rules;
  if (rules === undefined || !isObject(rules) || !isObject(words)) return words;
  if (Array.isArray(rules)) {
    if (Array.isArray(words) && words.some((w) => w?.id !== undefined)) {
      const byId = new Map(words.map((w) => [w.id, w]));
      return rules.map((r) => overlay(r, byId.get(r.id)));
    }
    if (Array.isArray(words)) return words.map((w, i) => overlay(rules[i], w));
    return rules.map((r, i) => overlay(r === null ? undefined : r, words[i]));
  }
  const out = { ...rules };
  for (const [k, w] of Object.entries(words)) out[k] = overlay(rules[k], w);
  return out;
}

/**
 * Something that is worded, or works, differently according to the situation. Every variant whose condition
 * holds is laid over it, the later ones on top. `worn` lists their ids, for the record of the campaign.
 */
export function dress(item, holds) {
  const on = (item?.variants ?? []).filter((v) => holds(v));
  if (!on.length) return item;
  // Other ways of telling the result belong to the result that they were written for.
  return on.reduce((x, { id, if: when, ...v }) => ({ ...overlay(x, v), ...(v.result && !v.more ? { more: undefined } : {}) }), { ...item, worn: on.map((v) => v.id) });
}

/** What is done again and again is not told in the same words every time. n: how often it has been done before. */
export function retold(item, n) {
  const i = n % ((item.more?.length ?? 0) + 1);
  return i ? { ...item, ...item.more[i - 1] } : item;
}

/** A sentence of the interface or the engine by its name, with its blanks filled in. */
export function speaker(words) {
  return (key, map = {}) => {
    const text = key.split('.').reduce((x, k) => x?.[k], words);
    if (typeof text !== 'string') throw new Error(`No wording for ${key}`);
    return text.replace(/\{(\w+)\}/g, (all, k) => (k in map ? String(map[k]) : all));
  };
}
