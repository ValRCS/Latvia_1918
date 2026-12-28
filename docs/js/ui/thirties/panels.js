// The desk beside the map in the last years before the war: six tabs, the regions and the neighbours.
import { broughtLink } from '../brought.js';
import { goodFor } from '../useful.js';
import { whySupport } from '../republic/support.js';
import { priceOfAction } from '../prices.js';
import { h } from '../dom.js';
import { trends } from '../trends.js';
import * as G from '../../engine/thirties/turn.js';
import * as P from '../../engine/republic/parliament.js';
import { LINES, income, lineEffect } from '../../engine/republic/economy.js';
import { PILLARS, cabinetSeats, majority } from '../../engine/thirties/lang.js';
import { report, spread } from '../../engine/thirties/reports.js';
import { CHAIRS, KINDS, palaceParts, palaceRisk } from '../../engine/thirties/regime.js';
import { holdChance, targets } from '../../engine/thirties/front.js';
import { COMPARED_FROM, forces1934, ifTheyCame } from '../../engine/thirties/forces.js';
import { versus } from '../signs.js';
import { label, parseMonth as T, yearOf } from '../../engine/calendar.js';
import { percent, relWord, signed } from '../format.js';
import { hemicycle, swatch } from '../republic/chamber.js';
import { arrow, coinRow, promiseLine } from '../republic/panels.js';
import { count, decimal, fill, percentSign, tr } from '../../engine/language.js';
import { coins } from '../republic/words.js';
import { advice, objective } from './advice.js';
import { armyInFact, band, chanceText, chanceWord, chips, figure, gaugeLines, list, moodOfPillar, moodWord, span, speaker } from './words.js';
import { sumIsOpen, sumPage } from './sum.js';
import { settleChance } from '../../engine/thirties/summer.js';
import { isGone, standing } from '../../engine/thirties/situation.js';
import { relations } from '../../engine/thirties/sum.js';

export const tabsOf = (s) => ['situation', s.way === 'leader' ? 'regime' : 'parliament', 'projects', 'abroad', 'defence', 'budget'];
const cap = (t) => t[0].toUpperCase() + t.slice(1);
/** The rules count reasons for half a year. On the page they add up to the chance of this turn. */
const forTurn = (rows, p) => { const all = rows.reduce((a, r) => a + r[1], 0); return all > 0 ? rows.map(([k, x]) => [k, (x * p) / all]) : rows; };
const pips = (n, of) => h('span', { class: 'pips', role: 'img', 'aria-label': tr('last.ofSteps', { n, of }) }, Array.from({ length: of }, (_, i) => h('i', { class: i < n ? 'on' : '' })));

/** The pieces that every page of the desk needs: links, buttons, lists of decisions. */
function kit(s, c, on) {
  const t = speaker(c); const tabs = tabsOf(s);
  const go = (target) => (tabs.includes(target) ? on.tab(target) : c.regions[target] ? on.region(target) : on.country(target));
  const link = (text, target) => h('button', { type: 'button', class: 'link', 'data-go': target, onclick: () => go(target) }, text);
  const odds = (x) => { const [lo, hi] = x.range ?? [x.odds, x.odds]; return h('span', { class: 'odds' }, `${chanceWord(lo, hi)}, ${chanceText(lo, hi)}`); };
  const button = (x, { label: text, desc } = {}) => {
    const a = x.action; const ap = a.ap ?? 1;
    const cost = [count('decisions', ap), x.cost ? coins(x.cost) : null].filter(Boolean).join(' + ');
    return h('button', { class: 'action', type: 'button', 'data-action': x.target ? `${a.id}:${x.target}` : a.id, disabled: !x.enabled, onclick: () => on.act(a.id, x.target) },
      h('span', { class: 'action-top' }, h('strong', {}, text ?? a.label), h('span', { class: 'cost' }, cost)), (desc ?? a.desc) && h('span', { class: 'action-desc' }, desc ?? a.desc),
      priceOfAction(s, c, a.special === 'counter' ? G.COUNTER : a), x.enabled ? [x.odds !== null && odds(x), gaugeLines(c, x)] : h('span', { class: 'why' }, x.reason));
  };
  const actions = (group, target = null, keep = () => true) => { const l = G.listActions(s, c, group, target).filter(keep); return l.length ? h('div', { class: 'actions' }, l.map((x) => button(x))) : null; };
  return { t, link, button, actions, words: (k) => list(c, k) };
}
/** “Cordial, +12”, or “At war, −60” when there is more to say than how well one gets on. */
const relation = (s, id, t) => { const v = Math.round(s.rel[id]); const x = standing(s, id); return `${x ? t(`standing.${x}`) : relWord(v)}, ${signed(v)}`; };
function bars(rows) { return h('ul', { class: 'bars' }, rows.map(([name, title, lo, hi = lo, text = span(lo, hi)]) => h('li', { title }, h('span', {}, name), band(lo, hi), h('b', {}, text)))); }

// ------------------------------------------------------------ situation

function situation(s, c, on, K) {
  const { t, link } = K; const [title, text] = objective(s, c); const st = s.stats;
  const first = list(c, `first.${s.way}`);
  const known = (k) => [K.words('names')[k], t(`health.${k}`), st[k]];
  const u = spread(s, c, (v) => 0.45 * v.stats.people + 0.3 * v.stats.law + 0.25 * v.stats.fair);
  return [
    h('section', { class: 'objective' }, h('h2', {}, title), h('p', {}, text)),
    s.turn === 1 && s.phase === 'act' && h('section', { class: 'first' }, h('h3', {}, t('first.title')), h('p', {}, fill(first[0], { n: s.ap }), link(t('tabs.projects'), 'projects'), first[1], link(t(`tabs.${tabsOf(s)[1]}`), tabsOf(s)[1]), first[2], link(t('tabs.abroad'), 'abroad'), first[3], link(t('tabs.defence'), 'defence'), first[4])),
    h('section', {}, h('h3', {}, t('advice.title')), h('ul', { class: 'advice' }, advice(s, c).map((a) => h('li', {}, h('p', {}, a.text), h('span', { class: 'who' }, a.who), a.links.map(([x, target]) => link(x, target)))))),
    h('section', {}, h('h3', {}, t('health.title')), bars([[t('health.unity'), t('health.unityTitle'), u[0], u[1]], known('law'), known('fair'), known('recog'), ...(s.way === 'saeima' ? [known('trust')] : [])]), broughtLink(s, c, on)),
    course(s, c),
  ];
}
/** How the campaign has gone. Without a parliament the mood is only known as it was reported, and the army not at all, so it is left out. */
export function course(s, c, o = {}) {
  const N = list(c, 'names'); const w = list(c, 'trend'); const leader = s.way === 'leader';
  const rows = ['farms', 'schools', 'towns', 'trade', 'law', ...(leader ? [] : ['army', 'people', 'party'])].map((key) => ({ name: N[key], key }));
  if (leader && !o.print) rows.push({ name: N.people, of: (x) => x.told }); // the last page has a larger drawing of it
  return trends(s, rows, { title: w.title, mark: { at: T('1939-09'), text: w.war }, ...(leader ? {} : { pm: w.pm, minister: w.minister }) }, o);
}

// ------------------------------------------------------------ the regime

function regime(s, c, on, K) {
  const { t, words } = K; const S = c.scenario; const st = s.stats;
  const told = words('regime.toldText'); const step = Object.keys(told).map(Number).sort((a, b) => b - a).find((k) => st.candour >= k);
  const p = palaceRisk(s, c);
  return [
    h('section', {}, h('h2', {}, t('regime.title')), h('p', { class: 'lede' }, t(s.flags.saeima ? 'regime.restored' : 'regime.lede'))),
    h('section', { class: 'told' }, h('div', { class: 'bloc-top' }, h('h3', {}, t('regime.told')), h('b', {}, String(Math.round(st.candour)))), band(0, st.candour), h('p', {}, told[step]), h('p', { class: 'small' }, t('regime.up'))),
    h('section', { class: 'risk' }, s.war ? h('p', {}, t('palace.war')) : [h('h3', {}, t('palace.title'), h('b', { class: p > 0.12 ? 'bad' : p > 0.04 ? 'warn' : 'good' }, chanceText(p))),
      h('dl', { class: 'ledger' }, forTurn(palaceParts(s, c), p).map(([id, x]) => [h('dt', {}, t(`palace.${id}`)), h('dd', {}, percentSign(signed(x * 100, 1)))]))]),
    h('section', {}, h('h3', {}, t('regime.chairs')), h('p', { class: 'small' }, t('regime.chairsHint')), G.quick(s, c) && h('p', { class: 'small good' }, t('regime.quick')),
      h('ul', { class: 'chairs' }, CHAIRS.map((id) => { const x = s.chairs[id];
        return h('li', {}, h('div', { class: 'bloc-top' }, h('strong', {}, c.name(x.name)), h('span', { class: `kind ${x.kind}` }, t(`regime.kinds.${x.kind}`))), h('p', { class: 'small' }, `${S.chairs[id].name}, ${t('regime.since', { when: label(x.since) })}`),
          h('details', { open: on.open(`chair-${id}`), ontoggle: (e) => on.toggled(`chair-${id}`, e.target.open) }, h('summary', {}, t('regime.change')), h('div', { class: 'kinds' }, KINDS.filter((k) => k !== x.kind).map((k) => { const a = G.listActions(s, c, 'chair', `${id}:${k}`)[0]; return a && h('button', { type: 'button', class: 'dine', 'data-action': `appoint:${id}:${k}`, disabled: !a.enabled, title: a.reason ?? '', onclick: () => on.act('appoint', `${id}:${k}`) }, a.enabled ? tr('sheets.forOne', { what: t(`regime.appoint.${k}`) }) : `${t(`regime.appoint.${k}`)}. ${a.reason}`); })))); }))),
    h('section', {}, h('h3', {}, t('regime.pillars')), h('p', { class: 'small' }, t('regime.pillarsHint')), h('ul', { class: 'blocs' }, PILLARS.map((id) => {
      const x = G.listActions(s, c, 'pillar', id)[0]; const r = report(s, c, `mood.${id}`);
      return h('li', {}, h('div', {}, h('div', { class: 'bloc-top' }, h('strong', {}, cap(S.pillars[id].name)), h('span', { class: r.hi < 38 ? 'bad' : '' }, moodOfPillar(s, c, id))), band(r.lo, r.hi, 38), h('p', { class: 'small' }, S.pillars[id].about), r.hi < c.rules.regime.drag.below && h('p', { class: 'small bad' }, t(`regime.drag.${id}`)),
        x && h('button', { type: 'button', class: 'dine', 'data-action': `dinner:${id}`, disabled: !x.enabled, title: x.reason ?? '', onclick: () => on.act('dinner', id) }, x.enabled ? t('regime.receive') : x.resting ? t('regime.received', { reason: x.reason }) : t('regime.plain'))));
    }))),
    K.actions('regime'),
  ];
}

// ------------------------------------------------------------ the Saeima

function parliament(s, c, on, K) {
  const { t, words } = K; const S = c.scenario; const pm = s.office === 'pm'; const truce = P.lastSpring(s);
  const seats = Object.fromEntries(Object.entries(s.blocs).map(([k, b]) => [k, b.seats])); const mine = cabinetSeats(s);
  const p = pm ? P.risk(s, c) : null;
  const promise = (q) => promiseLine(c, q);
  const officers = G.listActions(s, c, 'pillar', 'army')[0];
  return [
    h('section', {}, h('h2', {}, words('saeima.names')[s.chamber.no - 1]), hemicycle(c, seats, { inside: s.cabinet?.in ?? [], centre: `${mine} / ${s.chamber.size}`, under: tr('last.majorityIs', { majority: majority(s) }), own: s.bloc }),
      h('p', { class: 'lede' }, pm ? tr('last.yourCabinetHasSat', { when: label(s.cabinet.since) }) : s.office === 'minister' ? tr('last.youAreInA', { title: S.ministries[s.cabinet.ministry].title, bloc: S.blocs[s.cabinet.head].name }) : tr('last.leadTheCabinetSince', { n: cap(S.blocs[s.cabinet.head].name), when: label(s.cabinet.since) }))),
    truce && h('section', { class: 'risk' }, h('h3', {}, t('saeima.truce')), h('p', {}, t('saeima.truceText'))),
    pm && !truce && h('section', { class: 'risk' }, h('h3', {}, s.span >= 4 ? tr('last.chanceOfLosingOffice') : tr('last.chanceOfLosingOffice2'), h('b', { class: p > 0.3 ? 'bad' : p > 0.16 ? 'warn' : 'good' }, percent(p))), h('dl', { class: 'ledger' }, forTurn(P.riskParts(s, c), p).map(([x, y]) => [h('dt', {}, x), h('dd', {}, percentSign(signed(Math.round(y * 100))))]))),
    !pm && !truce && h('section', {}, h('h3', {}, tr('last.ifThisCabinetFell')), h('p', {}, tr('last.aVoteOfNo', { p: percent(G.motionChance(s)), p2: percent(P.askChance(s, c, 'motion')) }))),
    whySupport(s, c, on),
    h('section', {}, h('h3', {}, tr('last.thePartiesAndWhat')), h('ul', { class: 'blocs' }, S.order.filter((id) => s.blocs[id].seats > 0).map((id) => {
      const b = s.blocs[id]; const own = id === s.bloc; const inside = s.cabinet?.in.includes(id); const dine = !own && id !== 'red' && G.listActions(s, c, 'bloc', id)[0];
      return h('li', { class: inside ? 'inside' : '' }, swatch(id), h('div', {}, h('div', { class: 'bloc-top' }, h('strong', {}, cap(S.blocs[id].short)), h('span', {}, count('seats', b.seats))),
        h('p', { class: 'small' }, own ? tr('last.yourPartyAnElection', { n: Math.round(s.stats.party) }) : id === 'red' ? S.blocs[id].about : [`${inside ? tr('last.inTheCabinet') : ''}${cap(moodWord(c, b.mood))} (${Math.round(b.mood)}). `, inside ? '' : S.blocs[id].about]),
        pm && inside && !own && (s.cabinet.promises[id] ?? []).map(promise),
        dine && h('button', { type: 'button', class: 'dine', 'data-action': `dine:${id}`, disabled: !dine.enabled, title: dine.reason ?? '', onclick: () => on.act('dine', id) }, dine.enabled ? tr('last.inviteToDinner1') : dine.resting ? tr('last.dined', { reason: dine.reason }) : tr('last.inviteToDinner'))));
    }), h('li', {}, h('div', {}, h('div', { class: 'bloc-top' }, h('strong', {}, t('saeima.officers')), h('span', {}, `${moodWord(c, s.pillars.army.mood)} (${Math.round(s.pillars.army.mood)})`)), h('p', { class: 'small' }, S.pillars.army.about),
      officers && h('button', { type: 'button', class: 'dine', 'data-action': 'dinner:army', disabled: !officers.enabled, title: officers.reason ?? '', onclick: () => on.act('dinner', 'army') }, officers.enabled ? t('regime.receive') : officers.resting ? t('regime.received', { reason: officers.reason }) : t('regime.plain'))))) ),
    K.actions('parliament'),
  ];
}

// ------------------------------------------------------------ projects

function projects(s, c, on, K) {
  const { t, link } = K; const S = c.scenario;
  const all = G.targetsOf(s, c, 'project').map((id) => ({ id, p: S.projects[id], n: s.projects[id] ?? 0, x: G.listActions(s, c, 'project', id)[0] }));
  const open = all.filter((x) => x.n < x.p.steps && x.x).sort((a, b) => (b.x.enabled - a.x.enabled) || b.n / b.p.steps - a.n / a.p.steps);
  const done = all.filter((x) => x.n >= x.p.steps);
  const promised = new Set(s.way === 'saeima' && s.office === 'pm' ? Object.values(s.cabinet.promises).flat().filter((q) => q.type === 'project').map((q) => q.project) : []);
  const names = (ids) => ids.map((b) => S.blocs[b].short).join(', ');
  return [
    h('section', {}, h('h2', {}, t('projects.title')), h('p', { class: 'lede' }, t(s.office === 'pm' ? 'projects.lede' : 'projects.ledeOut')), h('p', { class: 'small' }, tr('useful.lasts')), s.way === 'saeima' && !P.lastSpring(s) && h('p', { class: 'small' }, t('projects.bills'))),
    h('ul', { class: 'projects' }, open.map(({ id, p, n, x }) => h('li', { class: promised.has(id) ? 'promised' : '' }, h('div', { class: 'bloc-top' }, h('strong', {}, p.name), pips(n, p.steps)), h('p', { class: 'action-desc' }, p.desc), goodFor(c, p, list(c, 'names')),
      s.way === 'saeima' && h('p', { class: 'small' }, promised.has(id) && h('b', { class: 'warn' }, t('projects.promised')), p.likes?.length ? t('projects.pleases', { who: names(p.likes) }) : '', p.dislikes?.length ? t('projects.annoys', { who: names(p.dislikes) }) : ''),
      K.button(x, { label: t(n === 0 ? 'projects.begin' : n === p.steps - 1 ? 'projects.finish' : 'projects.next'), desc: '' })))),
    done.length > 0 && h('section', {}, h('h3', {}, t('projects.finished')), h('ul', { class: 'done' }, done.map(({ p }) => h('li', {}, p.name)))),
    h('section', {}, h('h3', {}, t('projects.built')), h('ul', { class: 'done links' }, Object.entries(c.regions).map(([id, r]) => h('li', {}, link(`${r.name}: ${r.work.name}`, id), s.regions[id].owner === 'LV' ? pips(s.regions[id].works, 3) : h('span', { class: 'bad' }, t('projects.lost')))))),
  ];
}

// ------------------------------------------------------------ defence

function defence(s, c, on, K) {
  const { t, words, link } = K; const st = s.stats; const N = words('names'); const D = words('defence');
  const row = (k) => { const r = report(s, c, k); return [N[k], '', r.lo, r.hi]; };
  const at = s.war ? targets(s, c) : [];
  const steps = s.projects.staff ?? 0; const signs = words('signs');
  const real = armyInFact(s, c);
  const fronts = s.war && s.phase === 'act' ? forces1934(s, c).fronts : [];
  return [
    h('section', {}, h('h2', {}, t('defence.title')), bars([[t('defence.readiness'), t('defence.readinessText'), report(s, c, 'army').lo, report(s, c, 'army').hi], [t('defence.worth'), t('defence.worthText'), Math.min(100, real.lo), Math.min(100, real.hi), real.text], row('men'), row('arms'), [N.lines, '', st.lines]]),
      h('p', { class: 'small' }, t('defence.readinessText'), ' ', t((s.projects.east ?? 0) > 0 ? 'defence.turned' : 'defence.west')),
      real.lacks && h('p', { class: 'small warn' }, t(`defence.lacks.${real.lacks}`))),
    h('section', {}, h('p', { class: s.callup ? 'order' : 'lede' }, D.callup[s.callup]),
      s.orders.length > 0 && [h('h3', { class: 'gap' }, t('defence.orders')), h('dl', { class: 'ledger' }, s.orders.map((o) => [h('dt', {}, D.order[o.from]), h('dd', {}, t(o.due <= s.turn + 1 ? 'defence.due' : 'defence.later'))])), s.t >= T('1939-09') && h('p', { class: 'small' }, t('defence.sea'))]),
    !s.war && !s.flags.fallen && s.t >= COMPARED_FROM && h('section', { class: 'if-they-came' }, h('h3', {}, signs.title), versus(s, ifTheyCame(s, c), { place: 'desk', words: signs, titles: [signs.come, signs.stand] }),
      h('p', { class: 'small' }, signs.note, ' ', s.way === 'leader' ? signs.noteRange : '')),
    s.war && h('section', { class: 'front' }, h('h3', {}, t('defence.front')), h('p', { class: 'small' }, t(s.war.summer ? 'defence.frontSummer' : 'defence.frontText')), s.war.summer && h('p', { class: 'small' }, h('b', {}, t('defence.settle', { p: chanceText(settleChance(s, c)) }))), (s.flags.dead ?? 0) > 0 && h('p', { class: 'small' }, t('defence.dead', { n: Math.round(s.flags.dead * 10) * 100 })),
      h('ul', { class: 'blocs' }, Object.entries(c.regions).sort(([a], [b]) => at.includes(b) - at.includes(a)).map(([id, r]) => { const lv = s.regions[id].owner === 'LV'; const [a, b] = spread(s, c, (v) => holdChance(v, c, id)); const back = !lv && G.listActions(s, c, 'front', id)[0];
        return h('li', {}, h('div', {}, h('div', { class: 'bloc-top' }, link(r.name, id), h('span', { class: !lv ? 'bad' : at.includes(id) ? 'warn' : '' }, !lv ? t('defence.lost') : at.includes(id) ? t('defence.hold', { p: chanceText(a, b) }) : t('defence.calm'))),
          fronts.filter((f) => f.region === id).map((f) => versus(s, f, { place: `desk-${id}`, words: signs })),
          lv && s.phase === 'act' && h('button', { type: 'button', class: `dine ${s.flags.mainFront === id ? 'on' : ''}`, 'data-action': `focus:${id}`, 'aria-pressed': String(s.flags.mainFront === id), onclick: () => on.focus(id) }, t(s.flags.mainFront === id ? 'defence.main' : 'defence.make')),
          back && K.button(back))); }))),
    s.t < T('1939-10') && s.flags.estonia !== 'signed' && h('section', {}, h('h3', {}, t('defence.staff')), h('p', { class: 'small' }, D.staffText[steps], ' ', steps < 4 && link(c.scenario.projects.staff.name, 'projects'))),
    K.actions('defence'),
    sumIsOpen(s) && sumPage(s, c, link),
  ];
}

// ------------------------------------------------------------ budget

function budget(s, c, on, K) {
  const { t } = K; const S = c.scenario; const B = s.budget; const inc = income(s, c);
  const now = (k) => (k === 'army' ? figure(s, c, 'army') : String(Math.round(s.stats[k])));
  const move = (k) => effect(s, c, k, B.lines[k]);
  return [
    h('section', {}, h('h2', {}, t('budget.title')), h('p', { class: 'lede' }, `${B.year === yearOf(s.t) ? t('budget.this', { year: B.year }) : t('budget.last')} ${yearOf(s.t) < 1940 ? t('budget.next', { year: yearOf(s.t) + 1 }) : ''}`), h('p', { class: 'small' }, t('budget.coin'))),
    h('table', { class: 'lines' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, ''), h('th', { scope: 'col' }, tr('last.coins')), h('th', { scope: 'col' }, tr('last.now')), h('th', { scope: 'col' }, ''))),
      h('tbody', {}, LINES.map((k) => { const d = move(k); return h('tr', {}, h('th', { scope: 'row' }, S.lines[k].name, h('small', {}, S.lines[k].hint)), h('td', {}, coinRow(B.lines[k])), h('td', {}, now(k)), h('td', { class: d > 0.6 ? 'good' : d < -0.6 ? 'bad' : '' }, arrow(d))); }))),
    h('section', {}, h('h3', {}, t('budget.today')), h('dl', { class: 'ledger' }, inc.rows.map(([x, y]) => [h('dt', {}, x), h('dd', { class: y < 0 ? 'bad' : '' }, signed(y))]), h('dt', {}, h('b', {}, t('budget.total'))), h('dd', {}, String(inc.total)), h('dt', {}, t('budget.reserve')), h('dd', {}, String(Math.floor(s.stats.money))))),
  ];
}
/** What a number of coins does to a figure in half a year. The army has a rule of its own. */
export function effect(s, c, line, n) {
  const R = c.rules.season.army;
  return line === 'army' ? n * R.perCoin - s.stats.army * R.wear : lineEffect(s.stats[line], n);
}

// ------------------------------------------------------------ places

function abroad(s, c, on, K) {
  const { t, words } = K;
  return [
    h('section', {}, h('h2', {}, t('abroad.title')), h('p', { class: 'lede' }, s.office === 'opposition' ? t('abroad.out') : t(s.t >= T('1940-07') ? 'abroad.ledeLate' : s.t >= T('1939-10') ? 'abroad.ledeWar' : 'abroad.lede', { n: s.ap }))),
    h('ul', { class: 'countries' }, Object.entries(c.countries).map(([id, plain]) => {
      const k = G.dressed(s, plain);
      const gone = isGone(s, id); const v = Math.round(s.rel[id]); const n = G.listActions(s, c, `country:${id}`).filter((x) => x.enabled).length;
      return h('li', {}, h('button', { type: 'button', 'data-open': id, onclick: () => on.country(id) }, h('span', { class: 'action-top' }, h('strong', {}, k.name), h('span', { class: `rel ${gone || standing(s, id) === 'war' ? 'bad' : v >= 10 ? 'good' : v <= -10 ? 'bad' : ''}` }, gone ? words('gone')[id][0] : relation(s, id, t))),
        !gone && h('span', { class: 'action-desc' }, k.offers), h('span', { class: 'open' }, n === 0 ? t('abroad.none') : count('options', n))));
    })),
  ];
}
/** What relations with Moscow are worth in its own sum, in words. */
const worth = (x, t) => (Math.abs(x) < 0.05 ? t('abroad.neither') : t(x > 0 ? 'abroad.forYou' : -x < 1 ? 'abroad.against' : 'abroad.against1', { x: decimal(Math.abs(x), 1) }));
function country(s, c, id, on, K) {
  const { t, words, link } = K; const k = G.dressed(s, c.countries[id]); const v = Math.round(s.rel[id]); const gone = isGone(s, id); const P2 = c.scenario.projects;
  const near = { estonia: 'staff', finland: 'north', sweden: 'north', ...(P2.kaunas ? { lithuania: 'kaunas' } : {}) }[id];
  return [
    h('section', {}, h('button', { type: 'button', class: 'link back', onclick: () => on.tab('abroad') }, t('abroad.all')), h('h2', {}, k.name),
      gone ? [h('p', { class: 'holder RED' }, words('gone')[id][0]), h('p', {}, words('gone')[s.flags.summer && s.flags[id] === 'stood' ? `${id}Fought` : id][1])]
        : [h('div', { class: 'relation' }, h('div', { class: 'rel-track', role: 'img', 'aria-label': tr('last.relationsOnAScale', { v }) }, h('i', { class: v >= 0 ? 'pos' : 'neg', style: v >= 0 ? { left: '50%', width: `${v / 2}%` } : { left: `${50 + v / 2}%`, width: `${-v / 2}%` } })), h('span', {}, relation(s, id, t))), h('p', {}, k.about),
          h('div', { class: 'good-for' }, h('h3', {}, t('abroad.use')), h('p', { class: 'small' }, k.use, ' ', id === 'russia' && s.flags.peace && s.t < T('1940-12') && worth(relations(s, c), t)))],
      id === 'germany' && h('p', { class: 'small' }, t(`abroad.stake.${s.stats.stake < 15 ? 'low' : s.stats.stake < 60 ? 'mid' : 'high'}`, { x: Math.round(s.stats.stake) })),
      near && !gone && (s.projects[near] ?? 0) < P2[near].steps && h('p', { class: 'small' }, tr('abroad.also'), link(P2[near].name, 'projects'), tr('abroad.alsoEnd'))),
    !gone && K.actions(`country:${id}`),
  ];
}
function region(s, c, id, on, K) {
  const { t } = K; const r = c.regions[id]; const x = s.regions[id]; const w = r.work;
  if (x.owner !== 'LV') { const back = s.war && G.listActions(s, c, 'front', id)[0]; return [h('section', {}, h('h2', {}, r.name), h('p', { class: 'holder RED' }, t('region.lost')), h('p', {}, r.about), h('p', { class: 'small' }, t(s.from.regions[id] ? 'region.lostNew' : 'region.lostOld'))), back && h('div', { class: 'actions' }, K.button(back))]; }
  const build = G.listActions(s, c, 'region', id).find((a) => a.action.id === 'work');
  return [
    h('section', {}, h('h2', {}, r.name), h('p', {}, r.about)),
    s.war && s.phase === 'act' && h('button', { type: 'button', class: `focus-btn ${s.flags.mainFront === id ? 'on' : ''}`, 'data-action': `focus:${id}`, onclick: () => on.focus(id) }, t(s.flags.mainFront === id ? 'defence.main' : 'defence.make')),
    h('section', { class: 'work' }, h('div', { class: 'bloc-top' }, h('strong', {}, w.name), pips(x.works, 3)), h('p', { class: 'action-desc' }, x.works >= 3 ? t('region.done') : w.desc),
      x.works < 3 && goodFor(c, w, list(c, 'names'), x.works), x.works < 3 && (build ? K.button(build, { label: t(x.works === 0 ? 'region.begin' : x.works === 2 ? 'region.finish' : 'region.on'), desc: '' }) : h('p', { class: 'small' }, t('region.only'))),
      x.works >= 3 && h('p', { class: 'note-record' }, w.record ? [h('b', {}, t('region.real')), w.record] : t('region.invented'))),
    K.actions('region', id, (a) => a.action.id !== 'work'),
  ];
}

export function note(view, s, c) {
  const n = view.note;
  return n && h('div', { class: `note ${n.won ? '' : 'failed'}`, role: 'status' }, h('strong', {}, n.title), h('p', {}, n.text), chips(n.deltas, s, c), n.record && h('p', { class: 'note-record' }, h('b', {}, tr('last.inReality')), n.record));
}
export function renderPanel(s, c, view, on) {
  const K = kit(s, c, on); const p = view.panel; let body;
  if (p.type === 'region') body = region(s, c, p.id, on, K);
  else if (p.type === 'country') body = country(s, c, p.id, on, K);
  else if (!s.cabinet) body = h('section', { class: 'objective' }, h('h2', {}, objective(s, c)[0]), h('p', {}, objective(s, c)[1]));
  else body = { situation, regime, parliament, projects, abroad, defence, budget }[p.id](s, c, on, K);
  const tab = p.type === 'country' ? 'abroad' : p.type === 'tab' ? p.id : null;
  return h('div', { class: 'panel-inner' }, h('nav', { class: 'tabs six', 'aria-label': tr('last.departments') }, tabsOf(s).map((id) => h('button', { type: 'button', 'aria-current': tab === id ? 'page' : null, onclick: () => on.tab(id) }, K.t(`tabs.${id}`)))),
    h('div', { class: 'panel-body', tabindex: '-1' }, note(view, s, c), body));
}
