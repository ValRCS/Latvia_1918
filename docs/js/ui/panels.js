// The desk beside the map: situation, departments, and whichever place you have selected.
import { trends } from './trends.js';
import { h } from './dom.js';
import * as G from '../engine/turn.js';
import { monthlyBalance } from '../engine/economy.js';
import { heldBy } from '../engine/dsl.js';
import { occupier, offensiveOdds, reachable, HOSTILE } from '../engine/war.js';
import { priceOfAction } from './prices.js';
import { tooEarly, whereItStands, whyAttack, whyHold } from './why.js';
import { label, parseMonth } from '../engine/calendar.js';
import { describeDeltas, men, moodWord, oddsWord, percent, relWord, signed } from './format.js';
import { count, decimal, listing, tr } from '../engine/language.js';

const TAB_IDS = ['situation', 'army', 'abroad', 'home', 'council'];
export const TABS = TAB_IDS.map((id) => [id]);

/** Follow a pointer from one part of the desk to another: a tab, a region or a country. */
function go(target, c, on) {
  if (TAB_IDS.includes(target)) on.tab(target);
  else if (c.regions[target]) on.region(target);
  else on.country(target);
}
const goLink = (text, target, c, on) => h('button', { type: 'button', class: 'link', 'data-go': target, onclick: () => go(target, c, on) }, text);
/** A link inside a sentence, kept on one line with the punctuation that follows it. */
const inline = (text, target, after, c, on) => h('span', { class: 'keep' }, goLink(text, target, c, on), after);

/** Is this standing action available right now? Advisers only point at things that can be done. */
function canDo(s, c, id) {
  const a = c.actionById[id];
  return G.listActions(s, c, a.group).some((x) => x.action.id === id && x.enabled);
}

export function deltaChips(deltas, c) {
  const list = describeDeltas(deltas, c);
  return list.length ? h('ul', { class: 'chips' }, list.map((d) => h('li', { class: d.good ? 'up' : 'down' }, d.text))) : null;
}

/** Does this decision bring in more men? */
const recruits = (a) => (a.effects ?? []).some((e) => ['recruit', 'conscript'].includes(e[1]));
function actionButton(s, c, x, on, warning) {
  const a = x.action;
  const cost = [count('decisions', a.ap ?? 1), a.cost ? tr('war.roubles', { n: a.cost }) : null].filter(Boolean).join(' + ');
  return h('button', { class: 'action', type: 'button', 'data-action': a.id, disabled: !x.enabled, onclick: () => on.act(a.id, x.region) },
    h('span', { class: 'action-top' }, h('strong', {}, a.label), h('span', { class: 'cost' }, cost)),
    h('span', { class: 'action-desc' }, a.desc), priceOfAction(s, c, a), warning && h('span', { class: 'beware' }, warning),
    x.enabled ? (x.odds !== null && h('span', { class: 'odds' }, `${oddsWord(x.odds)}, ${percent(x.odds)}`)) : h('span', { class: 'why' }, x.reason));
}
const actions = (s, c, list, on) => h('div', { class: 'actions' }, list.map((x) => actionButton(s, c, x, on)));

export function note(view, c) {
  const n = view.note;
  if (!n) return null;
  return h('div', { class: `note ${n.won ? '' : 'failed'}`, role: 'status' }, h('strong', {}, n.title), h('p', {}, n.text), deltaChips(n.deltas, c));
}

// ------------------------------------------------------------ situation

function objective(s) {
  const T = (m) => parseMonth(m);
  const o = (r) => s.regions[r].owner;
  if (s.seat === 'saratov') return [tr('war.getBackAshore'), o('kurzeme') === 'RED' ? tr('war.theRedArmyHolds') : tr('war.youGovernAShip')];
  if (s.flags.treaty) return [tr('war.finishTheJob'), tr('war.theTreatyIsSigned')];
  if (s.t <= T('1918-12')) return [tr('war.existUntilSpring'), tr('war.theRedArmyIs')];
  if (s.t <= T('1919-02')) return [tr('war.holdTheCoast'), tr('war.kurzemeIsWhatIs')];
  if (o('riga') !== 'LV' && s.t < T('1919-08')) return [tr('war.takeBackRiga'), tr('war.everyoneWantsTheCapital')];
  if (s.forces.wra > 1 || ['GER', 'WRA'].includes(o('zemgale'))) return [tr('war.seeOffTheLast'), tr('war.thereIsStillA')];
  if (o('latgale') !== 'LV' && !s.flags.armistice) return [tr('war.freeLatgale'), tr('war.oneRegionIsMissing')];
  if (!s.flags.armistice) return [tr('war.stopTheWar'), tr('war.youHoldWhatYou')];
  if (!s.flags.elected) return [tr('war.letThePeopleVote'), tr('war.theGunsAreQuiet')];
  return [tr('war.getItInWriting'), tr('war.turnTheCeasefireInto')];
}

const SELLERS = [['gb-arms', 'britain'], ['se-arms', 'sweden'], ['pl-arms', 'poland'], ['de-arms', 'germany']];
const LENDERS = [['gb-loan', 'britain'], ['se-loan', 'sweden'], ['fi-loan', 'finland']];
const place = (id) => tr(`war.places.${id}`);

/** What the advisers say, most urgent first. Links are [text, target] and lead to where it can be done. */
export function advice(s, c) {
  const st = s.stats; const out = [];
  const b = monthlyBalance(s, c);
  const add = (w, who, text, ...links) => out.push({ w, who, text, links: links.filter(Boolean) });
  const can = (id) => s.phase === 'act' && canDo(s, c, id);
  const lenders = LENDERS.filter(([id]) => can(id));
  const borrow = lenders.length > 1 ? [tr('war.borrowAbroad'), 'abroad'] : lenders.length ? [tr('war.borrowIn', { place: place(lenders[0][1]) }), lenders[0][1]] : null;
  if (s.office === 'pm') {
    if (st.conf < 24) add(99, tr('war.partyWhip'), tr('war.youNoLongerHave'), [tr('war.goToPolitics'), 'council']);
    else if (st.conf < 38) add(80, tr('war.partyWhip'), tr('war.theCouncilIsRestless'), [tr('war.goToPolitics'), 'council']);
    if (st.treasury + b.net * s.span < 0) add(92, tr('war.financeMinister'), tr('war.weCannotPayEveryone', { x: borrow ? tr('war.printBorrowOrExplain') : tr('war.nobodyAbroadWillLend') }), borrow, can('notes') && [tr('war.printMoney'), 'home']);
    if (s.phase === 'act') {
      const worst = G.threats(s, c).sort((x, y) => x.hold - y.hold)[0];
      if (worst && worst.hold < 0.55) {
        const r = c.regions[worst.region];
        const ships = r.coast && can('gb-fleet');
        add(95, tr('war.commanderOfDefence'), `${tr(worst.hold < 0.3 ? 'war.loseProbably' : 'war.losePossibly', { region: r.name })} ${ships ? tr('war.trenchesWarshipsOrEvery') : tr('war.trenchesOrEveryMan')}`,
          [tr('war.defend', { name: r.name }), worst.region], ships && [tr('war.askForWarships'), 'britain'], [tr('war.raiseMen'), 'army']);
      }
    }
    if (st.arms < st.men * 0.8 && s.phase === 'act') {
      const sellers = SELLERS.filter(([id]) => can(id));
      const barns = can('salvage');
      const short = tr('war.weHaveMenWith', { n: men(st.men - st.arms) });
      if (sellers.length || barns) add(sellers.length ? 82 : 60, tr('war.quartermaster'), `${short} ${sellers.length ? `${tr('war.spare', { who: listing(sellers.map((x) => place(x[1]))) })}` : tr('war.nobodyAbroadCanHelp')}`,
        ...sellers.slice(0, 2).map(([, id]) => [id === 'germany' ? tr('war.buyFromTheGermans') : tr('war.ask', { place: place(id) }), id]), barns && [tr('war.searchTheBarns'), 'army']);
      else add(40, tr('war.quartermaster'), tr('war.iHaveAskedEveryone', { short }));
    }
    const best = Object.keys(s.regions).filter((r) => ['RED', 'WRA'].includes(s.regions[r].owner) && reachable(s, c, r)).map((r) => [r, offensiveOdds(s, c, r)]).sort((x, y) => y[1] - x[1])[0];
    if (best && best[1] > 0.55 && !s.orders.offensive && st.men > 0.6) add(78, tr('war.commanderOfDefence'), tr('war.weCouldTakeNow', { region: c.regions[best[0]].name, p: percent(best[1]) }), [tr('war.goTo', { region: c.regions[best[0]].name }), best[0]]);
    else if (best?.[0] === 'latgale' && can('pl-pact')) add(58, tr('war.foreignMinister'), tr('war.latgaleIsTooMuch'), [tr('war.talkToPoland'), 'poland']);
    if (['ally', 'withdrawing'].includes(s.stance) && s.t >= parseMonth('1919-02')) {
      const plot = s.flags.plot ?? 0;
      if (plot >= 45) add(88, tr('war.interiorMinister'), tr('war.theGermanOfficersHave'), [tr('war.goToPolitics'), 'council']);
      else if (plot >= 25) add(55, tr('war.interiorMinister'), tr('war.thereIsTalkIn'), [tr('war.goToPolitics'), 'council']);
    }
    // Going without help from abroad is a mistake that is easy to make without noticing.
    const never = s.flags.lastAbroad === undefined;
    const silent = never ? s.turn > 1 : s.t - s.flags.lastAbroad > (s.span > 1 ? 6 : 3);
    if (s.phase === 'act' && silent && openAbroad(s, c) > 1) add(never ? 83 : 50, tr('war.foreignMinister'), never ? tr('war.weHaveBeenA') : tr('war.weHaveNotSpoken'), [tr('war.seeWhoWillTalk'), 'abroad']);
  } else {
    const p = G.motionChance(s, c);
    add(70, tr('war.partySecretary'), p > 0.55 ? tr('war.theCabinetIsWobbling', { p: percent(p) }) : tr('war.theCabinetWouldSurvive', { p: percent(p) }), [tr('war.goToPolitics'), 'council']);
  }
  if (st.food + b.food < 18 && s.phase === 'act') {
    const flour = can('gb-relief'); const grain = can('ration');
    add(85, tr('war.supplyMinister'), tr('war.theBreadWillNot', { x: flour && grain ? tr('war.askTheAmericansOr') : flour ? tr('war.askTheAmericans') : grain ? tr('war.thereIsNoShip') : tr('war.iHaveNothingLeft') }), flour && [tr('war.askForAmericanFlour'), 'britain'], grain && [tr('war.requisitionGrain'), 'home']);
  }
  if (s.t >= parseMonth('1919-03') && !s.flags.did_land && s.office === 'pm') add(30, tr('war.agricultureMinister'), tr('war.weStillHaveNot'), [tr('war.promiseLand'), 'home']);
  if (st.morale < 32 && s.office === 'pm') add(60, tr('war.commanderOfDefence'), tr('war.theMenAreAt'), [tr('war.goToTheArmy'), 'army']);
  const calm = [tr('war.nothingIsOnFire'), tr('war.aQuietMorningI'), tr('war.threePetitionsTwoThreats'), tr('war.allMinistersAreIn'), tr('war.theTelephoneWorksNobody')];
  if (!out.length) add(1, tr('war.yourSecretary'), calm[s.turn % calm.length]);
  return out.sort((a, b2) => b2.w - a.w).slice(0, 3);
}

/** How many countries can usefully be approached this turn. */
const openAbroad = (s, c) => Object.keys(c.countries).filter((id) => G.listActions(s, c, `country:${id}`).some((x) => x.enabled)).length;

function situation(s, c, on) {
  const [title, text] = objective(s);
  const b = monthlyBalance(s, c);
  const threats = s.phase === 'act' ? G.threats(s, c) : [];
  return [
    h('section', { class: 'objective' }, h('h2', {}, title), h('p', {}, text)),
    s.turn === 1 && s.phase === 'act' && h('section', { class: 'first' }, h('h3', {}, tr('war.yourFirstMonth')), h('p', {}, tr('war.youHaveToSpend', { n: count('decisions', s.ap) }), inline(tr('war.army'), 'army', ',', c, on), tr('war.negotiateUnder'), inline(tr('war.abroad'), 'abroad', ',', c, on), tr('war.governUnder'), goLink(tr('war.tabs.home'), 'home', c, on), tr('war.and'), inline(tr('war.politics'), 'council', ',', c, on), tr('war.orSelectAnyRegion'))),
    s.phase === 'act' && s.office === 'pm' ? whereItStands(s, c, on, (text, target) => goLink(text, target, c, on)) : threats.length ? h('section', {}, h('h3', {}, tr('war.expectedAttacks')), h('ul', { class: 'threats' }, threats.map((x) => h('li', {},
      h('button', { type: 'button', class: 'link', onclick: () => on.region(x.region) }, tr('war.against', { side: c.sides[x.side].name, region: c.regions[x.region].name })),
      h('span', { class: x.hold >= 0.65 ? 'good' : x.hold >= 0.4 ? 'warn' : 'bad' }, tr('war.toHold', { p: percent(x.hold) })))))) : null,
    h('section', {}, h('h3', {}, tr('war.whatYourPeopleSay')), h('ul', { class: 'advice' }, advice(s, c).map((a) => h('li', {}, h('p', {}, a.text), h('span', { class: 'who' }, a.who), a.links.map(([text, target]) => goLink(text, target, c, on)))))),
    h('section', {}, h('h3', {}, s.span > 1 ? tr('war.eachMonthAtThis') : tr('war.thisMonthsForecast')), h('dl', { class: 'ledger' },
      h('dt', {}, tr('war.taxesAndCustoms')), h('dd', {}, tr('war.millions', { n: signed(b.income, 1) })), h('dt', {}, tr('war.armyAndOffices')), h('dd', {}, tr('war.millions', { n: signed(-b.upkeep, 1) })),
      h('dt', {}, tr('war.food')), h('dd', { class: b.food < 0 ? 'bad' : 'good' }, signed(b.food, 1)))),
    course(s), s.election ? electionChart(s, c) : null,
  ];
}
/** How the campaign has gone, on the desk and on the last page. */
export const course = (s, o) => trends(s, [{ name: tr('war.armyInThousands'), key: 'men', digits: 1 }, { name: tr('war.morale'), key: 'morale' }, { name: tr('war.food'), key: 'food' }, { name: tr('war.publicMood'), key: 'people' }, { name: tr('war.yourParty'), key: 'party' }, { name: tr('war.standing'), key: 'recog' }], { title: tr('war.howItHasGone'), pm: tr('war.youGoverned') }, o);

export function electionChart(s, c) {
  const L = c.scenario.election.labels; const real = c.scenario.election.real;
  const rows = Object.entries(s.election.seats).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...rows.map((r) => r[1]), 57);
  return h('section', { class: 'election' }, h('h3', {}, tr('war.constitutionalAssembly150Seats', { turnout: s.election.turnout })),
    h('ul', {}, rows.map(([k, n]) => h('li', { class: k === s.party ? 'mine' : '' }, h('span', { class: 'e-name' }, L[k]), h('span', { class: 'e-bar' }, h('i', { style: { width: `${(n / max) * 100}%` } })), h('span', { class: 'e-n' }, String(n)), h('span', { class: 'e-real' }, real[k] ? tr('war.real', { real: real[k] }) : '')))));
}

// ------------------------------------------------------------ departments

function army(s, c, on) {
  const st = s.stats;
  const armed = Math.min(1, st.arms / Math.max(st.men, 0.01));
  return [
    h('section', {}, h('h2', {}, tr('war.theArmy')), h('p', { class: 'lede' }, tr(armed >= 1 ? 'war.armyArmed' : 'war.armyPartly', { n: men(st.men), p: percent(armed), mood: moodWord(st.morale) })),
      h('p', { class: 'small' }, tr('war.selectARegionOn'), inline(tr('war.abroadMidSentence'), 'abroad', '.', c, on))),
    s.orders.offensive && h('div', { class: 'order' }, h('span', {}, tr('war.offensiveOrderedChance', { region: c.regions[s.orders.offensive].name, p: percent(offensiveOdds(s, c, s.orders.offensive)) })), !s.flags.ordered && s.office === 'pm' && h('button', { type: 'button', class: 'link', onclick: on.cancelOffensive }, tr('war.callItOff'))),
    s.office === 'pm' && s.phase === 'act' && whereItStands(s, c, on, (text, target) => goLink(text, target, c, on)),
    s.office === 'pm' ? h('div', { class: 'actions' }, G.listActions(s, c, 'army').map((x) => actionButton(s, c, x, on, recruits(x.action) && st.men - st.arms >= 0.5 && tr('why.noRifles', { n: men(st.men - st.arms) })))) : h('p', { class: 'small' }, tr('war.theArmyAnswersTo')),
  ];
}
/** One word on what a country is worth trying for now: how many of its decisions are open. */
function openCount(s, c, id) {
  const n = G.listActions(s, c, `country:${id}`).filter((x) => x.enabled).length;
  return n === 0 ? tr('abroad.none') : count('options', n);
}
function abroad(s, c, on) {
  const pm = s.office === 'pm';
  return [
    h('section', {}, h('h2', {}, tr('war.abroad')),
      h('p', { class: 'lede' }, pm ? tr('war.eightGovernmentsAllWith', { ap: s.ap }) : tr('war.outOfOfficeYou')),
      h('p', { class: 'small' }, tr('war.youCanAlsoSelect'))),
    h('ul', { class: 'countries' }, Object.entries(c.countries).map(([id, k]) => {
      const v = Math.round(s.rel[id]);
      return h('li', {}, h('button', { type: 'button', 'data-open': id, onclick: () => on.country(id) },
        h('span', { class: 'action-top' }, h('strong', {}, k.name), h('span', { class: `rel ${v >= 10 ? 'good' : v <= -10 ? 'bad' : ''}` }, `${relWord(v)}, ${signed(v)}`)),
        h('span', { class: 'action-desc' }, k.offers), h('span', { class: 'open' }, openCount(s, c, id))));
    })),
  ];
}
function home(s, c, on) {
  const b = monthlyBalance(s, c);
  return [
    h('section', {}, h('h2', {}, tr('war.homeAffairs')), h('p', { class: 'lede' }, tr(b.net >= 0 ? 'war.homeGains' : 'war.homeLoses', { mood: moodWord(s.stats.people), n: decimal(s.stats.treasury, 1), x: decimal(Math.abs(b.net), 1) })),
      (s.flags.inflation ?? 0) > 12 && h('p', { class: 'small' }, tr('war.pricesAreClimbingEvery'))),
    s.office === 'pm' ? actions(s, c, G.listActions(s, c, 'home'), on) : h('p', { class: 'small' }, tr('war.theseAreTheCabinets')),
  ];
}
function council(s, c, on) {
  const P = c.scenario.parties[s.party];
  const pm = s.office === 'pm';
  return [
    h('section', {}, h('h2', {}, pm ? tr('war.thePeoplesCouncil') : tr('war.theOppositionBenches')),
      h('p', { class: 'lede' }, pm ? tr('war.confidenceInYourCabinet', { mood: moodWord(s.stats.conf) }) : tr('war.rivalLede', { who: s.cabinetName ?? tr('war.rivalCabinet'), mood: moodWord(s.stats.conf) })),
      h('p', { class: 'small' }, tr('war.supportAgainstAUsual', { name: P.name, abbr: P.abbr, n: Math.round(s.stats.party), baseline: P.baseline }))),
    !pm && actions(s, c, G.listActions(s, c, 'bench'), on),
    actions(s, c, G.listActions(s, c, 'council'), on),
  ];
}

// ------------------------------------------------------------ places

const strength = (n) => (n < 0.6 ? tr('war.veryWeak') : tr('war.effective', { n: men(Math.round(n)) }));

function region(s, c, id, on) {
  const r = c.regions[id]; const o = s.regions[id].owner;
  const force = { RED: s.forces.red, GER: s.forces.ger, WRA: s.forces.wra, EST: s.forces.est }[o];
  const attacks = s.phase === 'act' ? s.plan.filter((m) => m.target === id) : [];
  const list = G.listActions(s, c, 'region', id);
  const mine = s.phase === 'act' && s.office === 'pm';
  const foe = HOSTILE.includes(o) || o === 'GER' ? occupier(s, c, id) : null;
  const attack = mine && (reachable(s, c, id) || s.orders.offensive === id); const early = attack && tooEarly(s, c, id);
  const canFocus = s.phase === 'act' && s.office === 'pm' && (o === 'LV' && attacks.some((m) => HOSTILE.includes(m.side)));
  return [
    h('section', {}, h('h2', {}, r.name), h('p', { class: `holder ${o}` }, o === 'GER' && s.stance === 'withdrawing' ? tr('war.germanOccupationTroopsOn') : tr('war.heldBy', { side: c.sides[o].name })), h('p', {}, r.about),
      o !== 'LV' && force !== undefined && h('p', { class: 'small' }, foe && [tr(foe.reserves >= 0.5 ? 'why.hereWithReserves' : 'why.here', { strength: strength(foe.there + foe.reserves) }), ' '], tr('war.inTheWholeCountry', { side: c.sides[o].name, strength: strength(force) })),
      s.regions[id].fort > 0 && h('p', { class: 'small' }, tr('war.fortifiedLevelOf3', { fort: s.regions[id].fort }))),
    attacks.map((m) => h('p', { class: 'order' }, tr(m.side === 'RED' || m.side === 'WRA' ? 'war.expected' : 'war.plans', { side: c.sides[m.side].name, strength: strength(m.power) }))),
    o === 'GER' && ['ally', 'truce'].includes(s.stance) && s.office === 'pm' && h('p', { class: 'small' }, tr('war.attackingGermanTroopsEnds')),
    canFocus && h('button', { type: 'button', class: `focus-btn ${s.focus === id ? 'on' : ''}`, 'aria-pressed': String(s.focus === id), onclick: () => on.focus(id) }, s.focus === id ? tr('war.thisIsTheMain') : tr('war.makeThisTheMain')),
    mine && attacks.some((m) => HOSTILE.includes(m.side)) && o !== 'EST' && whyHold(s, c, id, on),
    attack && h('div', { class: 'before-attack' }, early && h('p', { class: 'early' }, early, h('span', { class: 'who' }, tr('war.commanderOfDefence'))), whyAttack(s, c, id, on)),
    s.office === 'pm' ? actions(s, c, list, on) : h('p', { class: 'small' }, tr('war.theCabinetCommandsThe')),
  ];
}

function country(s, c, id, on) {
  const k = c.countries[id]; const v = Math.round(s.rel[id]);
  return [
    h('section', {}, h('button', { type: 'button', class: 'link back', onclick: () => on.tab('abroad') }, tr('war.allCountries')), h('h2', {}, k.name), h('div', { class: 'relation' }, h('div', { class: 'rel-track', role: 'img', 'aria-label': tr('war.relationsOnAScale', { v }) }, h('i', { class: v >= 0 ? 'pos' : 'neg', style: v >= 0 ? { left: '50%', width: `${v / 2}%` } : { left: `${50 + v / 2}%`, width: `${-v / 2}%` } })), h('span', {}, `${relWord(v)}, ${signed(v)}`)),
      h('p', {}, k.about),
      id === 'britain' && (s.flags.fleetUntil ?? 0) >= s.t && h('p', { class: 'order' }, tr('war.theSquadronIsOn', { when: label(s.flags.fleetUntil) })),
      s.office !== 'pm' && h('p', { class: 'small' }, tr('war.outOfOfficeYou2'))),
    actions(s, c, G.listActions(s, c, `country:${id}`), on),
  ];
}

export function renderPanel(s, c, view, on) {
  const p = view.panel;
  let body;
  if (p.type === 'region') body = region(s, c, p.id, on);
  else if (p.type === 'country') body = country(s, c, p.id, on);
  else body = { situation, army, abroad, home, council }[p.id](s, c, on);
  const tab = p.type === 'country' ? 'abroad' : p.type === 'tab' ? p.id : null;
  return h('div', { class: 'panel-inner' },
    h('nav', { class: 'tabs', 'aria-label': tr('war.departments') }, TABS.map(([id]) => h('button', { type: 'button', 'aria-current': tab === id ? 'page' : null, onclick: () => on.tab(id) }, tr(`war.tabs.${id}`)))),
    h('div', { class: 'panel-body', tabindex: '-1' }, note(view, c), body),
  );
}
export { heldBy };
