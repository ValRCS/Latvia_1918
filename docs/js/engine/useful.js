// What a project or a public work is good for, in kinds and not in figures. It is worked out from the rules, so that a new rule brings its own advice.

const isStat = (path) => !path.includes('.');
/** Every numeric effect of the whole work, path by path. */
function sum(...lists) {
  const out = {};
  for (const [path, x] of lists.flatMap((l) => l ?? [])) if (typeof x === 'number' && !path.startsWith('flag.') && path !== 'fn') out[path] = (out[path] ?? 0) + x;
  return out;
}
const gains = (x) => Object.entries(x).reduce((a, [path, v]) => a + Math.max(0, v) * (isStat(path) ? 1 : 0.3), 0);

/** work: { steps, each, step, finish }. Returns { main, also, harms: [paths], last: does the last step bring at least half of it? } */
export function useful({ steps = 3, each = [], step = {}, finish = [] }) {
  const every = each.map(([path, x]) => [path, typeof x === 'number' ? x * steps : x]);
  const all = sum(every, ...Object.values(step), finish);
  const up = Object.entries(all).filter(([, x]) => x > 0).sort((a, b) => b[1] - a[1]); const most = Math.max(0, ...up.filter(([p]) => isStat(p)).map(([, x]) => x));
  // Friendships and moods run on a longer scale than the figures, and are worth less apiece.
  const main = up.filter(([p, x]) => (isStat(p) ? x >= most * 0.6 && x >= 2 : x >= 20)).map(([p]) => p);
  const also = up.filter(([p, x]) => !main.includes(p) && x >= (isStat(p) ? 2 : 5)).map(([p]) => p);
  const harms = Object.entries(all).filter(([p, x]) => x <= (isStat(p) ? -2 : -5)).sort((a, b) => a[1] - b[1]).map(([p]) => p);
  return { main, also, harms, last: gains(sum(each, step[steps], finish)) >= gains(all) / 2 };
}
