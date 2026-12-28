// The desk beside the map in the parliamentary years.
import { broughtLink } from '../brought.js';
import { goodFor } from '../useful.js';
import { whySupport } from './support.js';
import { h } from '../dom.js';
import { trends } from '../trends.js';
import * as G from '../../engine/republic/turn.js';
import * as P from '../../engine/republic/parliament.js';
import { LINES, income, lineEffect } from '../../engine/republic/economy.js';
import { cabinetSeats, majority, test } from '../../engine/republic/lang.js';
import { FIRST, finishedAt, votes, workAt } from '../../engine/republic/works.js';
import { label, monthOf, parseMonth, yearOf } from '../../engine/calendar.js';
import { oddsWord, percent, relWord, signed } from '../format.js';
import { hemicycle, swatch } from './chamber.js';
import { coins, describe, moodOf, NAMES } from './words.js';
import { count, percentSign, tr } from '../../engine/language.js';

const TAB_IDS = ['situation', 'parliament', 'projects', 'abroad', 'budget'];
export const TABS = TAB_IDS.map((id) => [id]);
const T = parseMonth;
const cap = (t) => t[0].toUpperCase() + t.slice(1);

function go(target, c, on) {
  if (TAB_IDS.includes(target)) on.tab(target);
  else if (c.regions[target]) on.region(target);
  else on.country(target);
}
const goLink = (text, target, c, on) => h('button', { type: 'button', class: 'link', 'data-go': target, onclick: () => go(target, c, on) }, text);
const inline = (text, target, after, c, on) => h('span', { class: 'keep' }, goLink(text, target, c, on), after);

export function chips(deltas, c) {
  const list = describe(deltas, c);
  return list.length ? h('ul', { class: 'chips' }, list.map((d) => h('li', { class: d.good ? 'up' : 'down' }, d.text))) : null;
}
function button(x, on, { label: text, desc } = {}) {
  const a = x.action;
  const ap = a.ap ?? 1;
  const cost = [ap ? count('decisions', ap) : tr('peace.free'), x.cost ? coins(x.cost) : null].filter(Boolean).join(' + ');
  return h('button', { class: 'action', type: 'button', 'data-action': x.target ? `${a.id}:${x.target}` : a.id, disabled: !x.enabled, onclick: () => on.act(a.id, x.target) },
    h('span', { class: 'action-top' }, h('strong', {}, text ?? a.label), h('span', { class: 'cost' }, cost)),
    (desc ?? a.desc) && h('span', { class: 'action-desc' }, desc ?? a.desc),
    x.enabled ? (x.odds !== null && h('span', { class: 'odds' }, `${oddsWord(x.odds)}, ${percent(x.odds)}`)) : h('span', { class: 'why' }, x.reason));
}
const actions = (list, on) => h('div', { class: 'actions' }, list.map((x) => button(x, on)));

export function note(view, c) {
  const n = view.note;
  if (!n) return null;
  return h('div', { class: `note ${n.won ? '' : 'failed'}`, role: 'status' }, h('strong', {}, n.title), h('p', {}, n.text), chips(n.deltas, c), n.record && h('p', { class: 'note-record' }, h('b', {}, tr('peace.inReality2')), n.record));
}
const bar = (name, x, title) => h('li', { title }, h('span', {}, name), h('span', { class: 'mini' }, h('i', { class: x < 32 ? 'low' : '', style: { width: `${Math.round(x)}%` } })), h('b', {}, String(Math.round(x))));

// ------------------------------------------------------------ situation

export function objective(s) {
  if (s.t >= T('1934-05')) return [tr('peace.oneMoreNight'), tr('peace.itIsWarmThe')];
  if (s.t >= T('1934-03')) return [tr('peace.aQuietSpring'), tr('peace.estoniaHasClosedIts')];
  if (s.t >= T('1933-07')) return [tr('peace.holdItTogether'), tr('peace.theWorstOfThe')];
  if (s.t >= T('1930-07')) return [tr('peace.getThroughTheCrisis'), tr('peace.tradeAndWorkWill')];
  if (s.t >= T('1928-07')) return [tr('peace.mendTheRoof'), tr('peace.theseAreGoodYears')];
  if (s.t >= T('1925-07')) return [tr('peace.finishSomething'), tr('peace.everybodyHasBegunA')];
  if ((s.projects.lats ?? 0) < 3 && s.t >= T('1921-01')) return [tr('peace.moneyThatMeansSomething'), tr('peace.pricesClimbEveryMonth')];
  if (s.t < T('1921-01')) return [tr('peace.learnToCount'), tr('peace.theWarWasWon')];
  return [tr('peace.buildTheCountry'), tr('peace.landSchoolsTracksTreaties')];
}

const doable = (s, c, group, id, target = null) => s.phase === 'act' && G.listActions(s, c, group, target).some((x) => x.action.id === id && x.enabled);
const openAbroad = (s, c) => Object.keys(c.countries).filter((id) => G.listActions(s, c, `country:${id}`).some((x) => x.enabled)).length;

/** What the advisers say, most urgent first. Links are [text, target]. */
export function advice(s, c) {
  const st = s.stats; const out = []; const S = c.scenario;
  const add = (w, who, text, ...links) => out.push({ w, who, text, links: links.filter(Boolean) });
  const lost = s.lost && c.regions[s.lost].name;
  const next = Object.entries(c.regions).find(([id]) => doable(s, c, 'region', 'work', id));
  if (s.office === 'pm') {
    const p = P.risk(s, c); const short = majority(s) - cabinetSeats(s);
    if (short > 0 && !P.lastSpring(s)) add(96, tr('peace.partyWhip'), `${tr('peace.shortOf', { n: short })} ${doable(s, c, 'parliament', 'reshuffle') ? tr('peace.findSomebodyWhoIs') : tr('peace.iAmCountingThe')}`, [tr('peace.goToTheSaeima'), 'parliament']);
    else if (p > 0.22) add(84, tr('peace.partyWhip'), tr('peace.iPutItAt', { p: percent(p), x: s.t - s.cabinet.since > 24 ? tr('peace.weHaveBeenHere') : tr('peace.iWouldTalkTo') }), [tr('peace.seeWhy'), 'parliament']);
    const cold = s.cabinet.in.filter((id) => id !== s.bloc && s.blocs[id].mood < 36).sort((a, b) => s.blocs[a].mood - s.blocs[b].mood)[0];
    if (cold && !P.lastSpring(s)) add(90, tr('peace.partyWhip'), tr('peace.haveStoppedLaughingAt', { n: cap(S.blocs[cold].name) }), [tr('peace.inviteThemToDinner'), 'parliament']);
    for (const [id, list] of Object.entries(s.cabinet.promises)) for (const q of list) if (q.type === 'project') {
      const left = (s.projects[q.project] ?? 0) < S.projects[q.project].steps;
      if (left && (s.flags.movedAt?.[q.project] ?? -99) < s.t - (monthOf(s.t) === 7 ? 6 : 0) && doable(s, c, 'project', 'project', q.project)) add(monthOf(s.t) === 7 ? 86 : 58, tr('peace.yourSecretary'), tr('peace.youPromisedProgressThis', { bloc: S.blocs[id].name, project: S.projects[q.project].name, x: monthOf(s.t) === 7 ? tr('peace.theYearIsRunning') : tr('peace.itIsStillEarly') }), [tr('peace.goToProjects'), 'projects']);
    }
    if (st.money >= 4 && next) add(56, tr('peace.financeMinister'), tr('peace.thereAreInThe', { coins: coins(Math.floor(st.money)) }), [tr('peace.buildIn', { name: next[1].name }), next[0]]);
    const dam = S.projects.dam.steps - (s.projects.dam ?? 0);
    if (s.t >= T('1930-01') && dam > 0 && [0, 1].includes(spare(s, c, 'dam')) && doable(s, c, 'project', 'project', 'dam')) add(72, tr('peace.financeMinister'), tr('steps.call', { n: dam }), [tr('peace.goToProjects'), 'projects']);
    if (st.money < 1) add(s.t >= T('1930-01') ? 88 : 62, tr('peace.financeMinister'), tr('peace.theReserveIsEmpty'), doable(s, c, 'parliament', 'levy') && [tr('later.levy'), 'parliament'], doable(s, c, 'country:britain', 'gb-loan') && [tr('peace.tryTheCityOf'), 'britain'], [tr('peace.seeTheBudget'), 'budget']);
    if (s.t < T('1934-01') && st.towns < 45 && S.projects.relief && doable(s, c, 'project', 'project', 'relief')) add(71, tr('peace.welfareMinister'), tr('later.relief'), [tr('peace.goToProjects'), 'projects']);
  } else if (s.office === 'opposition' && !P.lastSpring(s)) {
    const m = G.motionChance(s); const seen = P.askChance(s, c, 'motion');
    add(80, tr('peace.partySecretary'), m > 0.42 ? tr('peace.theCabinetIsWobbling', { p: percent(m), p2: percent(seen) }) : tr('peace.theCabinetWouldSurvive', { p: percent(m) }), [tr('peace.goToTheSaeima'), 'parliament']);
  } else if (s.office === 'minister') {
    add(74, tr('peace.yourDeputy'), tr('peace.theDeskIsYours', { ministry: S.ministries[s.cabinet.ministry].name }), [tr('peace.goToProjects'), 'projects']);
    if (s.cabinet.strength < 32 && !P.lastSpring(s)) add(82, tr('peace.yourDeputy'), tr('peace.thisCabinetWillNot'), [tr('peace.goToTheSaeima'), 'parliament']);
  }
  if (S.projects.readings && test(s, S.projects.readings.show) && (s.projects.readings ?? 0) < S.projects.readings.steps && !s.flags.workedThisTurn.readings && s.ap > 0 && spare(s, c, 'readings') >= 0) {
    const v = votes(s, c, 'readings'); const k = v.need - v.yes; const near = v.list.filter((x) => x.wants).sort((a, b) => a.wants - b.wants)[0];
    if (k <= 0) add(83, tr('peace.partyWhip'), tr('votes.ready', { n: v.yes, need: v.need }), [tr('peace.goToProjects'), 'projects']);
    else if (near) add(79, tr('peace.partyWhip'), near.wants <= 26 ? tr('votes.call', { k, bloc: S.blocs[near.id].name }) : tr('votes.far', { k }), [tr('peace.inviteThemToDinner'), 'parliament'], [tr('peace.goToProjects'), 'projects']);
  }
  if (s.office !== 'opposition') { // what has only just become possible abroad
    const fresh = c.actions.filter((a) => a.call && s.t + s.span - 1 >= T(a.from) && s.t < T(a.from) + 7 && !s.flags[`did_${a.id}`] && doable(s, c, a.group, a.id));
    if (fresh.length) add(63, tr('peace.foreignMinister'), fresh.map((a) => a.call).join(' '), ...fresh.map((a) => a.group.slice(8)).map((id) => [c.countries[id].name, id]));
  }
  if ((s.projects.lats ?? 0) < 3 && s.t >= T('1921-01')) add(s.t >= T('1922-01') ? 87 : 66, tr('peace.financeMinister'), tr('peace.pricesHaveGoneUp'), doable(s, c, 'project', 'project', 'lats') && [tr('peace.pushItThrough'), 'projects']);
  const worst = LINES.slice().sort((a, b) => st[a] - st[b])[0];
  const who = { farms: [tr('peace.agricultureMinister'), tr('peace.theFarmsAreGoing')], schools: [tr('peace.educationMinister'), tr('peace.theSchoolsAreCold')], army: [tr('peace.commanderOfDefence'), tr('peace.iHaveMoreGenerals')], towns: [tr('peace.welfareMinister'), tr('peace.thereAreFamiliesLiving')], trade: [tr('peace.railwayDirector'), tr('peace.nothingIsMovingIt')] };
  if (st[worst] < 32) add(70, who[worst][0], who[worst][1], [tr('peace.seeTheBudget'), 'budget']);
  if (st.trust < 34) add(76, tr('peace.speakerOfTheSaeima'), tr('peace.theyHaveBegunTo'), [tr('peace.defendIt'), 'parliament']);
  if (lost && (s.flags.q ?? 0) > 0 && s.t < T('1933-01')) add(40, tr('peace.foreignMinister'), tr('peace.theMatterOfIs', { lost, q: s.flags.q }));
  if (s.phase === 'act' && s.turn > 3 && s.t - (s.flags.lastAbroad ?? T('1920-09')) > 24 && openAbroad(s, c) > 2) add(42, tr('peace.foreignMinister'), tr('peace.nobodyAbroadHasHeard'), [tr('peace.seeWhoWillTalk'), 'abroad']);
  if (s.t >= T('1929-07') && s.t < T('1930-07') && st.money < 4) add(64, tr('peace.financeMinister'), tr('peace.theAmericansSayThat'), [tr('peace.seeTheBudget'), 'budget']);
  if ((s.flags.thunder ?? 0) > 14 && s.t < T('1934-05')) add(68, tr('peace.interiorMinister'), tr('peace.theBoysInGrey'), [tr('peace.goToTheSaeima'), 'parliament']);
  const calm = [tr('peace.nothingIsOnFire'), tr('peace.twoDeputationsABrass'), tr('peace.allYourMinistersAre'), tr('peace.theUmbrellaStandIs'), tr('peace.iHaveMovedYour'), tr('peace.itIsAFine')];
  if (!out.length) add(1, tr('peace.yourSecretary'), calm[s.turn % calm.length]);
  return out.sort((a, b) => b.w - a.w).slice(0, 3);
}

function situation(s, c, on) {
  const [title, text] = objective(s);
  return [
    h('section', { class: 'objective' }, h('h2', {}, title), h('p', {}, text)),
    s.turn === 1 && s.phase === 'act' && h('section', { class: 'first' }, h('h3', {}, tr('peace.yourFirstMonths')), h('p', {}, tr('peace.youHaveDecisionsUntil', { ap: s.ap }), inline(tr('peace.projects'), 'projects', ',', c, on), tr('peace.onYourPartnersIn'), inline(tr('peace.saeima'), 'parliament', ',', c, on), tr('peace.onOtherCountries'), inline(tr('peace.abroad'), 'abroad', ',', c, on), tr('peace.orSelectARegion'), inline(tr('peace.budget'), 'budget', '.', c, on))),
    h('section', {}, h('h3', {}, tr('peace.whatYourPeopleSay')), h('ul', { class: 'advice' }, advice(s, c).map((a) => h('li', {}, h('p', {}, a.text), h('span', { class: 'who' }, a.who), a.links.map(([t, target]) => goLink(t, target, c, on)))))),
    h('section', {}, h('h3', {}, tr('peace.theHealthOfThe')), h('ul', { class: 'bars' },
      bar(NAMES.trust, s.stats.trust, tr('peace.whetherPeopleWouldMiss')),
      bar(NAMES.recog, s.stats.recog, tr('peace.howSeriouslyOtherCountries')), bar(NAMES.fair, s.stats.fair, tr('peace.howTheGermansJews'))), broughtLink(s, c, on)),
    course(s),
  ];
}
/** How the campaign has gone, on the desk and on the last page. */
export const course = (s, o) => trends(s, [...LINES, 'people', 'party'].map((key) => ({ name: NAMES[key], key })), { title: tr('peace.howItHasGone'), pm: tr('peace.youGoverned'), minister: tr('peace.youWereAMinister'), mark: { at: T('1930-07'), text: tr('peace.theWorldCrisisArrives') } }, o);

// ------------------------------------------------------------ Saeima

/** What a partner was promised, and what has become of it. Chapter 3 shows it in the same way. */
export function promiseLine(c, p) {
  const S = c.scenario;
  const text = p.type === 'line' ? tr('peace.promise.line', { n: p.min, line: S.lines[p.line].name.toLowerCase() }) : p.type === 'project' ? tr('peace.promise.project', { project: S.projects[p.project].name }) : tr('peace.promise.ministry');
  const state = p.type === 'ministry' ? 'given' : (p.kept ?? null) === null ? 'promised' : p.kept ? 'kept' : 'broken';
  return h('span', { class: `promise ${p.kept === false ? 'bad' : ''}` }, `${cap(text)}: ${tr(`peace.promise.${state}`)}`);
}
function parliament(s, c, on) {
  const S = c.scenario;
  const pm = s.office === 'pm';
  const seats = Object.fromEntries(Object.entries(s.blocs).map(([k, b]) => [k, b.seats]));
  const mine = cabinetSeats(s);
  const name = tr(`peace.chambers.${s.chamber.no}`);
  const p = pm ? P.risk(s, c) : null;
  return [
    h('section', {}, h('h2', {}, name),
      hemicycle(c, seats, { inside: s.cabinet?.in ?? [], centre: `${mine} / ${s.chamber.size}`, under: tr('peace.majorityIs', { majority: majority(s) }), own: s.bloc }),
      h('p', { class: 'lede' }, pm ? tr('peace.yourCabinetHasSat', { when: label(s.cabinet.since) }) : s.office === 'minister' ? tr('peace.youAreInA', { title: S.ministries[s.cabinet.ministry].title, bloc: S.blocs[s.cabinet.head].name }) : tr('peace.leadTheCabinetSince', { n: cap(S.blocs[s.cabinet.head].name), when: label(s.cabinet.since) }))),
    pm && P.lastSpring(s) && h('section', { class: 'risk' }, h('h3', {}, tr('peace.nobodyIsTryingTo')), h('p', {}, tr('peace.thereHasBeenNo'))),
    pm && !P.lastSpring(s) && h('section', { class: 'risk' }, h('h3', {}, s.span >= 4 ? tr('peace.chanceOfLosingOffice') : tr('peace.chanceOfLosingOffice2'), h('b', { class: p > 0.3 ? 'bad' : p > 0.16 ? 'warn' : 'good' }, percent(p))),
      h('dl', { class: 'ledger' }, P.riskParts(s, c).map(([t, x]) => [h('dt', {}, t), h('dd', {}, percentSign(signed(Math.round(x * 100))))]))),
    !pm && P.lastSpring(s) && h('section', {}, h('h3', {}, tr('peace.nobodyIsTryingTo2')), h('p', {}, tr('peace.thereHasBeenNo2'))),
    !pm && !P.lastSpring(s) && h('section', {}, h('h3', {}, tr('peace.ifThisCabinetFell')), h('p', {}, tr('peace.aVoteOfNo', { p: percent(G.motionChance(s)), p2: percent(P.askChance(s, c, 'motion')) })), h('p', { class: 'small' }, `${tr(`peace.grip.${s.cabinet.strength >= 60 ? 'firm' : s.cabinet.strength >= 40 ? 'fair' : s.cabinet.strength >= 25 ? 'loose' : 'gone'}`)} ${s.office === 'opposition' ? tr('peace.theLongerYouAre') : ''}`)),
    whySupport(s, c, on),
    h('section', {}, h('h3', {}, tr('peace.thePartiesAndWhat')), h('ul', { class: 'blocs' }, S.order.filter((id) => s.blocs[id].seats > 0).map((id) => {
      const b = s.blocs[id]; const own = id === s.bloc; const inside = s.cabinet?.in.includes(id);
      const dine = !own && G.listActions(s, c, 'bloc', id)[0];
      return h('li', { class: inside ? 'inside' : '' }, swatch(id),
        h('div', {}, h('div', { class: 'bloc-top' }, h('strong', {}, cap(S.blocs[id].short)), h('span', {}, count('seats', b.seats))),
          h('p', { class: 'small' }, own ? tr('peace.yourPartyAnElection', { n: Math.round(s.stats.party) }) : id === 'red' ? S.blocs[id].about : [`${inside ? tr('peace.inTheCabinet') : ''}${cap(moodOf(b.mood))} (${Math.round(b.mood)}). `, inside ? '' : S.blocs[id].about]),
          pm && inside && !own && (s.cabinet.promises[id] ?? []).map((q) => promiseLine(c, q)),
          dine && id !== 'red' && h('button', { type: 'button', class: 'dine', 'data-action': `dinner:${id}`, disabled: !dine.enabled, title: dine.reason ?? tr('peace.oneDecisionTheyWill'), onclick: () => on.act('dinner', id) }, dine.enabled ? tr('peace.inviteToDinner1') : dine.resting ? tr('peace.dined', { reason: dine.reason }) : tr('peace.inviteToDinner'))));
    }))),
    actions(G.listActions(s, c, 'parliament'), on),
  ];
}

// ------------------------------------------------------------ projects

/** Turns that are left for the steps that are left: 0 if there is just enough time, less if there is not. */
const spare = (s, c, id) => G.turnsLeft(s) - (s.flags.workedThisTurn[id] ? 1 : 0) - (c.scenario.projects[id].steps - (s.projects[id] ?? 0));
/** Can it still be finished in this chapter? Said only when time is short. */
function inTime(s, c, id) {
  const x = spare(s, c, id); if (x > 1 && id !== 'dam') return null;
  return h('p', { class: 'small in-time' }, x < 0 && h('b', { class: 'warn' }, tr('steps.late'), ' '), (x === 0 || x === 1) && h('b', { class: 'warn' }, tr('steps.last'), ' '), id === 'dam' && tr('steps.carries'));
}

/** Who would vote for a law that needs more than a majority, and what is missing. */
function whipCount(s, c, id) {
  const v = votes(s, c, id); const S = c.scenario; const rank = (x) => (x.for ? 0 : x.wants === null ? 1000 : x.wants);
  return h('div', { class: 'whip-count' }, h('p', { class: 'small' }, h('b', { class: v.yes >= v.need ? 'good' : 'warn' }, tr('votes.title', { n: v.yes, size: v.size, need: v.need }))),
    h('ul', {}, [...v.list].sort((a, b) => rank(a) - rank(b)).map((x) => h('li', { class: x.for ? 'yes' : '' }, swatch(x.id), h('span', {}, `${cap(S.blocs[x.id].short)}, ${x.seats}`), h('span', {}, x.for ? tr('votes.for') : x.wants === null ? tr('votes.never') : tr('votes.wants', { n: x.wants }))))),
    h('p', { class: 'small' }, tr('votes.favour')));
}

const pips = (n, of) => h('span', { class: 'pips', role: 'img', 'aria-label': tr('peace.ofSteps', { n, of }) }, Array.from({ length: of }, (_, i) => h('i', { class: i < n ? 'on' : '' })));
function projects(s, c, on) {
  const S = c.scenario;
  const list = Object.entries(S.projects).filter(([, p]) => test(s, p.show)).map(([id, p]) => ({ id, p, n: s.projects[id] ?? 0, x: G.listActions(s, c, 'project', id)[0] }));
  const open = list.filter((x) => x.n < x.p.steps).sort((a, b) => (b.x.enabled - a.x.enabled) || b.n / b.p.steps - a.n / a.p.steps);
  const done = list.filter((x) => x.n >= x.p.steps);
  const promised = new Set(s.office === 'pm' ? Object.values(s.cabinet.promises).flat().filter((q) => q.type === 'project').map((q) => q.project) : []);
  const names = (ids) => ids.map((b) => S.blocs[b].short).join(', ');
  return [
    h('section', {}, h('h2', {}, tr('peace.projects')), h('p', { class: 'lede' }, s.office === 'pm' ? tr('peace.eachDecisionMovesOne') : tr('peace.youAreNotHead')),
      h('p', { class: 'small' }, tr('peace.stepsThatAreTaken'), ' ', tr('useful.lasts'))),
    h('ul', { class: 'projects' }, open.map(({ id, p, n, x }) => h('li', { class: promised.has(id) ? 'promised' : '' },
      h('div', { class: 'bloc-top' }, h('strong', {}, p.name), pips(n, p.steps)),
      h('p', { class: 'action-desc' }, p.desc), goodFor(c, p, NAMES), p.vote && whipCount(s, c, id), inTime(s, c, id),
      h('p', { class: 'small' }, promised.has(id) && h('b', { class: 'warn' }, tr('peace.promisedToAPartner')), p.likes?.length ? tr('peace.pleases', { names: names(p.likes) }) : '', p.dislikes?.length ? tr('peace.annoys', { names: names(p.dislikes) }) : ''),
      button(x, on, { label: n === 0 ? tr('peace.begin') : n === p.steps - 1 ? tr('peace.finishIt') : tr('peace.nextStep'), desc: '' })))),
    done.length > 0 && h('section', {}, h('h3', {}, tr('peace.finished')), h('ul', { class: 'done' }, done.map(({ p }) => h('li', {}, p.name)))),
    h('section', {}, h('h3', {}, tr('peace.builtInTheRegions')), h('ul', { class: 'done links' }, Object.entries(c.regions).flatMap(([id, r]) => {
      const ours = s.regions[id].owner === 'LV'; const at = workAt(s, c, id);
      const line = (w, n, of) => h('li', {}, goLink(`${r.name}: ${w.name}`, id, c, on), ours ? pips(n, of) : h('span', { class: 'bad' }, tr('peace.gone')));
      return [line(r.work, Math.min(s.regions[id].works, FIRST), FIRST), at.second && line(at.work, at.n, at.steps)].filter(Boolean);
    }))),
  ];
}

// ------------------------------------------------------------ budget

export const arrow = (d) => tr(d > 0.6 ? 'peace.rising' : d < -0.6 ? 'peace.falling' : 'peace.steady');
function budget(s, c) {
  const S = c.scenario; const B = s.budget; const inc = income(s, c);
  return [
    h('section', {}, h('h2', {}, tr('peace.theBudget')), h('p', { class: 'lede' }, `${tr(B.year === yearOf(s.t) ? 'peace.budgetThis' : 'peace.budgetLast', { year: B.year })} ${s.t < T('1934-01') ? tr(s.office === 'pm' ? 'peace.budgetNextYou' : 'peace.budgetNextThey', { year: yearOf(s.t) + 1 }) : tr('peace.budgetNone')}`),
      h('p', { class: 'small' }, tr('peace.oneCoinIsAbout'))),
    h('table', { class: 'lines' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, ''), h('th', { scope: 'col' }, tr('peace.coins')), h('th', { scope: 'col' }, tr('peace.now')), h('th', { scope: 'col' }, ''))),
      h('tbody', {}, LINES.map((k) => { const d = lineEffect(s.stats[k], B.lines[k]); return h('tr', {}, h('th', { scope: 'row' }, S.lines[k].name, h('small', {}, S.lines[k].hint)), h('td', {}, coinRow(B.lines[k])), h('td', {}, String(Math.round(s.stats[k]))), h('td', { class: d > 0.6 ? 'good' : d < -0.6 ? 'bad' : '' }, arrow(d))); }))),
    h('section', {}, h('h3', {}, tr('peace.whatWouldComeIn')), h('dl', { class: 'ledger' }, inc.rows.map(([t, x]) => [h('dt', {}, t), h('dd', { class: x < 0 ? 'bad' : '' }, signed(x))]), h('dt', {}, h('b', {}, tr('peace.coinsForTheYear'))), h('dd', {}, String(inc.total)), h('dt', {}, tr('peace.alreadyInTheReserve')), h('dd', {}, String(Math.floor(s.stats.money))))),
  ];
}
export const coinRow = (n) => h('span', { class: 'coins', role: 'img', 'aria-label': coins(n) }, Array.from({ length: n }, () => h('i', {})), n === 0 ? '–' : null);

// ------------------------------------------------------------ places

function abroad(s, c, on) {
  return [
    h('section', {}, h('h2', {}, tr('peace.abroad')), h('p', { class: 'lede' }, s.office === 'opposition' ? tr('peace.outOfOfficeYou') : tr('peace.eightGovernmentsAndNone', { ap: s.ap }))),
    h('ul', { class: 'countries' }, Object.entries(c.countries).map(([id, k]) => {
      const v = Math.round(s.rel[id]);
      const n = G.listActions(s, c, `country:${id}`).filter((x) => x.enabled).length;
      return h('li', {}, h('button', { type: 'button', 'data-open': id, onclick: () => on.country(id) },
        h('span', { class: 'action-top' }, h('strong', {}, k.name), h('span', { class: `rel ${v >= 10 ? 'good' : v <= -10 ? 'bad' : ''}` }, `${relWord(v)}, ${signed(v)}`)),
        h('span', { class: 'action-desc' }, k.offers), h('span', { class: 'open' }, n === 0 ? tr('abroad.none') : count('options', n))));
    })),
  ];
}
function country(s, c, id, on) {
  const k = c.countries[id]; const v = Math.round(s.rel[id]);
  const near = { estonia: 'baltic', lithuania: 'baltic', russia: 'moscow' }[id];
  return [
    h('section', {}, h('button', { type: 'button', class: 'link back', onclick: () => on.tab('abroad') }, tr('peace.allCountries')), h('h2', {}, k.name), h('div', { class: 'relation' }, h('div', { class: 'rel-track', role: 'img', 'aria-label': tr('peace.relationsOnAScale', { v }) }, h('i', { class: v >= 0 ? 'pos' : 'neg', style: v >= 0 ? { left: '50%', width: `${v / 2}%` } : { left: `${50 + v / 2}%`, width: `${-v / 2}%` } })), h('span', {}, `${relWord(v)}, ${signed(v)}`)),
      h('p', {}, k.about),
      id === 'russia' && s.lost && h('p', { class: 'order' }, tr('peace.itHolds', { region: c.regions[s.lost].name, x: s.flags.q ? tr('peace.youHaveOpenedOf', { q: s.flags.q }) : tr('peace.nobodyHasYetFound') })),
      near && h('p', { class: 'small' }, tr('abroad.also'), goLink(c.scenario.projects[near].name, 'projects', c, on), tr('abroad.alsoEnd'))),
    actions(G.listActions(s, c, `country:${id}`), on),
  ];
}
const real = (w) => h('p', { class: 'note-record' }, h('b', {}, tr('peace.inReality2')), w.record);
function region(s, c, id, on) {
  const r = c.regions[id]; const x = s.regions[id]; const at = workAt(s, c, id); const w = at.work; const before = finishedAt(s, c, id).filter((y) => y !== w);
  const list = G.listActions(s, c, 'region', id);
  const build = list.find((a) => a.action.id === 'work');
  if (x.owner !== 'LV') return [h('section', {}, h('h2', {}, r.name), h('p', { class: `holder ${x.owner}` }, tr('peace.heldBySovietRussia')), h('p', {}, r.about), h('p', { class: 'small' }, tr('peace.theArmyCannotBring')), s.flags.q ? h('p', { class: 'order' }, tr('peace.ofFourLocksOpened', { q: s.flags.q })) : null)];
  return [
    h('section', {}, h('h2', {}, r.name), h('p', {}, r.about)),
    h('section', { class: 'work' }, h('div', { class: 'bloc-top' }, h('strong', {}, w.name), pips(at.n, at.steps)), h('p', { class: 'action-desc' }, at.done ? tr('peace.finishedAndInUse') : w.desc),
      !at.done && goodFor(c, w, NAMES, at.n), !at.done && (build ? button(build, on, { label: at.n === 0 ? tr('peace.beginBuilding') : at.n === at.steps - 1 ? tr('peace.finishIt') : tr('peace.goOnBuilding'), desc: '' }) : h('p', { class: 'small' }, tr('peace.onlyAHeadOf'))),
      at.done && real(w)),
    before.map((y) => h('section', { class: 'work' }, h('div', { class: 'bloc-top' }, h('strong', {}, y.name), pips(FIRST, FIRST)), h('p', { class: 'action-desc' }, tr('peace.finishedAndInUse')), real(y))),
    actions(list.filter((a) => a.action.id !== 'work'), on),
  ];
}

export function renderPanel(s, c, view, on) {
  const p = view.panel;
  let body;
  if (p.type === 'region') body = region(s, c, p.id, on);
  else if (p.type === 'country') body = country(s, c, p.id, on);
  else if (!s.cabinet) body = situation({ ...s, office: 'opposition', cabinet: { in: [], head: s.bloc, strength: 50, since: s.t } }, c, on).slice(0, 1);
  else body = { situation, parliament, projects, abroad, budget }[p.id](s, c, on);
  const tab = p.type === 'country' ? 'abroad' : p.type === 'tab' ? p.id : null;
  return h('div', { class: 'panel-inner' },
    h('nav', { class: 'tabs', 'aria-label': tr('peace.departments') }, TABS.map(([id]) => h('button', { type: 'button', 'aria-current': tab === id ? 'page' : null, onclick: () => on.tab(id) }, tr(`peace.tabs.${id}`)))),
    h('div', { class: 'panel-body', tabindex: '-1' }, note(view, c), body));
}
