// What a turn has in common in every chapter after the first: a queue of dispatches, the player's answer
// to each, standing decisions with their reasons and odds, and the record of it all.
// A chapter supplies its language and the hooks below, and keeps what is its own: money, politics, endings.

import { outcome, record } from './log.js';
import { retold } from './wording.js';
import { keepPrivate } from './press.js';
import { rand, pick } from './rng.js';
import { label, parseMonth } from './calendar.js';
import { tr } from './language.js';

/** Joins two lists of changes: later values replace earlier ones for the same figure. */
export function merge(into, more) {
  for (const d of more) { const prev = into.find((x) => x.path === d.path); if (prev) prev.to = d.to; else into.push(d); }
  return into;
}

/** A number below n that has not come up lately. */
export function pickFresh(s, n, key) {
  const used = new Set((s.flags.used ??= {})[key] ?? []);
  let free = Array.from({ length: n }, (_, i) => i).filter((i) => !used.has(i));
  if (!free.length) { used.clear(); free = Array.from({ length: n }, (_, i) => i); }
  const i = pick(s, free);
  used.add(i);
  s.flags.used[key] = [...used];
  return i;
}

/**
 * lang        what makeLanguage() returned
 * clampAll    (s) => keeps every figure within its limits
 * maxActions  (s) => decisions in a turn
 * mine        (s, e) => is this dispatch the player's own to decide?
 * first       (s, c) => true if something other than a dispatch comes first; it sets s.phase itself
 * last        (s, c) => true if no decisions follow the dispatches; it sets s.phase itself
 * fill        (s, c, e) => the dispatch with its blanks filled in, or null
 * subject     (s, e) => what it was about, for the record
 * lean        (s, options) => id of the option somebody else's cabinet prefers
 * lobbyChance (s, c), stance (s, { stance, bad, swayed }) => effects of the player's reaction
 * why         (s, c, action, target) => a further reason why something cannot be done, or null
 * odds        (s, c, action, target) => odds of an action, or null
 * cost        (s, c, action, target) => coins it takes
 * perform     (s, c, action, target) => outcome of a special action
 * dress       (s, item) => the action as it is worded, and works, in the present situation
 * view        (s, c, item) => more to show beside an option or action, such as a range of odds
 * press       (s) => 'free' or 'regime', for the public versions of private stories
 * words       wording for reasons and defaults: see WORDS
 */
export function makeCycle(H) {
  const { test, apply, chance, resolve } = H.lang;
  const W = H.words;
  const T = parseMonth;
  const dress = H.dress ?? ((s, item) => item);
  /** Which wording was on the table, if it was not the usual one. */
  const times = (s, same) => (s.log ?? []).filter(same).length;
  const worn = (x) => (x.worn ? { worn: x.worn } : {});

  const eventNow = (s, c, id) => { const e = c.eventById[id]; return e ? H.fill?.(s, c, e) ?? (H.fill && (e.dynamic || e.regional) ? null : e) : null; };
  const affordable = (s, o) => !(o.cost && s.stats.money < o.cost);
  const open = (s, o) => test(s, o.if) && affordable(s, o);

  /** What the player must deal with next. Sets s.phase. */
  function settle(s, c) {
    if (H.first?.(s, c)) return;
    while (s.queue.length) {
      const e = eventNow(s, c, s.queue[0]);
      if (e && test(s, e.if)) {
        s.phase = 'event';
        if (!H.mine(s, e) && !s.leanings[e.id]) s.leanings[e.id] = H.lean(s, e.options.filter((o) => open(s, o) && test(s, o.show)));
        return;
      }
      s.queue.shift();
    }
    if (H.last?.(s, c)) return;
    if (s.apTurn !== s.turn) { s.ap = H.maxActions(s); s.apTurn = s.turn; } // counted once your position is settled
    s.phase = 'act';
  }

  /** Picks up a saved campaign. A dispatch that no longer exists in the content is passed over. */
  function resume(s, c) {
    if (s.phase === 'event' && !c.eventById[s.queue[0]]) settle(s, c);
    return s;
  }

  const currentEvent = (s, c) => (s.phase === 'event' && s.queue.length ? eventNow(s, c, s.queue[0]) : null);
  function eventOptions(s, e, c) {
    return e.options.filter((o) => !o.show || test(s, o.show)).map((o) => ({
      option: o, enabled: open(s, o), odds: o.odds ? chance(s, o.odds) : null, why: !affordable(s, o) ? W.needsReserve(o.cost) : open(s, o) ? null : o.needs ?? null, ...(H.view && c ? H.view(s, c, o) : {}),
    }));
  }

  function takeOption(s, c, e, optionId, ctx) {
    const o = e.options.find((x) => x.id === optionId);
    if (!o || !open(s, o) || (o.show && !test(s, o.show))) throw new Error(`Option ${optionId} is not available for ${e.id}`);
    if (o.cost) s.stats.money -= o.cost;
    const out = resolve(s, retold(o, times(s, (x) => x.event === e.id && x.option === o.id)), { ...ctx, c });
    if (o.cost) out.deltas.unshift({ path: 'money', from: s.stats.money + o.cost, to: s.stats.money });
    if (!e.dynamic) s.done[e.id] = o.id;
    if (out.headline) s.notes.push({ w: out.weight ?? e.weight ?? 60, kind: 'event', head: out.headline, body: out.body ?? out.text });
    else if (o.print) s.notes.push({ w: e.filler ? 47 : e.dynamic ? 30 : 54, kind: 'event', head: e.title.toUpperCase(), body: out.text });
    // What has neither a headline nor leave to be printed is between you and whoever was in the room. The paper may have heard something.
    else keepPrivate(s, e, o, out, H.press?.(s));
    H.clampAll(s);
    return { ...out, option: o };
  }
  function next(s, c, e) {
    s.queue.shift();
    if (e.then && !s.done[e.then] && !s.queue.includes(e.then)) s.queue.unshift(e.then);
    settle(s, c);
  }

  function decide(s, c, optionId) {
    const e = currentEvent(s, c);
    if (!e) throw new Error('No event to decide');
    if (!H.mine(s, e)) throw new Error('The cabinet decides this one');
    const about = H.subject?.(s, e) ?? {};
    const out = takeOption(s, c, e, optionId, {});
    record(s, 'decide', { event: e.id, option: optionId, ...worn(e), ...about, ...outcome(out) });
    next(s, c, e);
    return { ...out, event: e };
  }

  /** The player reacts to a decision that belongs to somebody else's cabinet. */
  function respond(s, c, stance, optionId) {
    const e = currentEvent(s, c);
    if (!e) throw new Error('No event to answer');
    let choice = s.leanings[e.id];
    let swayed = null;
    if (stance === 'lobby') { swayed = rand(s) < H.lobbyChance(s, c); if (swayed) choice = optionId; }
    const about = H.subject?.(s, e) ?? {};
    const out = takeOption(s, c, e, choice, { skip: ['party', 'mood.', 'bloc.'] });
    merge(out.deltas, apply(s, H.stance(s, { stance, bad: out.risky && !out.won, swayed }), { c }));
    record(s, 'respond', { event: e.id, stance, ...(stance === 'lobby' ? { wanted: optionId, swayed } : {}), option: choice, ...worn(e), ...about, ...outcome(out) });
    next(s, c, e);
    return { ...out, event: e, stance, swayed };
  }

  // ---------------------------------------------------------------- standing decisions

  function why(s, c, a, target) {
    if (a.office !== 'any' && ![a.office].flat().includes(s.office)) return W.wrongSeat;
    if (a.from && s.t + s.span - 1 < T(a.from)) return W.notBefore(label(T(a.from)));
    if (a.to && s.t > T(a.to)) return W.passed;
    if (a.once && s.flags[`did_${a.id}`]) return W.done;
    const key = target ? `${a.id}:${target}` : a.id;
    if ((s.cool[key] ?? 0) > s.t) return W.again(label(s.cool[key]));
    if (!test(s, a.if)) return a.needs ?? W.conditions;
    const own = H.why?.(s, c, a, target);
    if (own) return own;
    if ((a.cost ?? 0) > s.stats.money) return W.needsReserve(a.cost);
    if ((a.ap ?? 1) > s.ap) return s.ap === 0 ? W.noneLeft : W.needsDecisions(a.ap);
    return null;
  }
  const visibleNow = (s, a) => {
    if (a.office !== 'any' && ![a.office].flat().includes(s.office)) return false;
    if (a.to && s.t > T(a.to)) return false;
    if (a.from && s.t + s.span - 1 < T(a.from) - 6) return false;
    if (a.once && s.flags[`did_${a.id}`]) return false;
    if (a.show && !test(s, a.show)) return false;
    return true;
  };
  const oddsOf = (s, c, a, target) => H.odds?.(s, c, a, target) ?? (a.odds ? chance(s, a.odds) : null);

  /** Actions of a group, such as 'project', 'region' or 'country:estonia', with reasons when blocked. */
  function listActions(s, c, group, target = null) {
    return c.actions.filter((a) => a.group === group && visibleNow(s, a)).map((plain) => {
      const a = dress(s, plain);
      const reason = s.phase === 'act' ? why(s, c, a, target) : W.first;
      return { action: a, target, enabled: !reason, reason, resting: s.phase === 'act' && (s.cool[target ? `${a.id}:${target}` : a.id] ?? 0) > s.t, odds: oddsOf(s, c, a, target), cost: H.cost?.(s, c, a, target) ?? a.cost ?? 0, ...(H.view ? H.view(s, c, a) : {}) };
    });
  }

  function act(s, c, actionId, target = null) {
    const a = dress(s, c.actionById[actionId]);
    const reason = s.phase === 'act' ? why(s, c, a, target) : tr('reasons.notNow');
    if (reason) throw new Error(`${actionId}: ${reason}`);
    s.ap -= a.ap ?? 1;
    if (a.group.startsWith('country:')) s.flags.lastAbroad = s.t;
    if (a.cost) s.stats.money -= a.cost;
    if (a.cool) s.cool[target ? `${a.id}:${target}` : a.id] = s.t + a.cool;
    if (a.once) s.flags[`did_${a.id}`] = true;
    const out = (a.special && H.perform(s, c, a, target, () => oddsOf(s, c, a, target))) || resolve(s, retold(a, times(s, (x) => x.do === 'act' && x.id === a.id)), { c });
    if (a.cost && out.deltas) out.deltas.unshift({ path: 'money', from: s.stats.money + a.cost, to: s.stats.money });
    H.clampAll(s);
    if (out.headline) s.notes.push({ w: out.weight ?? 35, kind: 'action', head: out.headline, body: out.body ?? out.text });
    record(s, 'act', { id: a.id, ...(target ? { target } : {}), ...worn(a), ...outcome(out) });
    return { ...out, action: a, target };
  }

  return { settle, resume, currentEvent, eventOptions, decide, respond, why, listActions, act };
}

/** The usual reasons, in the language of the moment. A chapter can bring its own. */
export const WORDS = {
  get wrongSeat() { return tr('reasons.wrongSeat'); }, get passed() { return tr('reasons.passed'); }, get done() { return tr('reasons.done'); }, get conditions() { return tr('reasons.conditions'); },
  get first() { return tr('reasons.deskFirst'); }, get noneLeft() { return tr('reasons.noneLeft'); },
  notBefore: (when) => tr('reasons.notBefore', { when }), again: (when) => tr('reasons.again', { when }), needsReserve: (n) => tr('reasons.needsReserve', { n }), needsDecisions: (n) => tr('reasons.needsDecisions', { n }),
};
