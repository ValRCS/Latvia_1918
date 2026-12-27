// What a decision takes from the player that can be counted: money, men, rifles and food. It is read from the rules, so that
// a screen can print it before the decision is taken. What a battle costs is not in here: nobody knows that beforehand.
import * as war from './dsl.js';
import * as republic from './republic/lang.js';
import * as thirties from './thirties/lang.js';

const BOOKS = { 1918: [war, ['treasury', 'men', 'arms', 'food']], 1920: [republic, ['money']], 1934: [thirties, ['money', 'men', 'arms']] };
const round = (x) => Math.round(x * 100) / 100;

/** Items: [{ key, sure, worst }], both as positive numbers. sure: what it costs in any case; worst: what it costs if it goes badly. */
export function losses(s, c, item) {
  const [lang, keys] = BOOKS[c.chapter.id];
  const net = (...parts) => lang.foresee(s, parts.flatMap((x) => x ?? []), keys);
  const ends = item.odds ? [net(item.effects, item.win?.effects), net(item.effects, item.lose?.effects)] : [net(item.effects)];
  return keys.map((key) => {
    const paid = ends.map((x) => Math.max(0, -x[key])); const fee = ['money', 'treasury'].includes(key) ? item.cost ?? 0 : 0;
    return { key, sure: round(Math.min(...paid) + fee), worst: round(Math.max(...paid) + fee) };
  }).filter((x) => x.worst > 0);
}
