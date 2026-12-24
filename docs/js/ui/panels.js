// The desk beside the map: situation, departments, and whichever place you have selected.
import { h } from './dom.js';
import * as G from '../engine/turn.js';
import { monthlyBalance } from '../engine/economy.js';
import { heldBy } from '../engine/dsl.js';
import { offensiveOdds, reachable, HOSTILE } from '../engine/war.js';
import { label, parseMonth } from '../engine/calendar.js';
import { describeDeltas, men, moodWord, oddsWord, percent, relWord, signed } from './format.js';

export const TABS = [['situation', 'Situation'], ['army', 'Army'], ['home', 'Home'], ['council', 'Politics']];

export function deltaChips(deltas, c) {
  const list = describeDeltas(deltas, c);
  return list.length ? h('ul', { class: 'chips' }, list.map((d) => h('li', { class: d.good ? 'up' : 'down' }, d.text))) : null;
}

function actionButton(x, on) {
  const a = x.action;
  const cost = [`${a.ap ?? 1} ${(a.ap ?? 1) === 1 ? 'decision' : 'decisions'}`, a.cost ? `${a.cost} m roubles` : null].filter(Boolean).join(' + ');
  return h('button', { class: 'action', type: 'button', 'data-action': a.id, disabled: !x.enabled, onclick: () => on.act(a.id, x.region) },
    h('span', { class: 'action-top' }, h('strong', {}, a.label), h('span', { class: 'cost' }, cost)),
    h('span', { class: 'action-desc' }, a.desc),
    x.enabled ? (x.odds !== null && h('span', { class: 'odds' }, `${oddsWord(x.odds)}, ${percent(x.odds)}`)) : h('span', { class: 'why' }, x.reason));
}
const actions = (list, on) => h('div', { class: 'actions' }, list.map((x) => actionButton(x, on)));

export function note(view, c) {
  const n = view.note;
  if (!n) return null;
  return h('div', { class: `note ${n.won ? '' : 'failed'}`, role: 'status' }, h('strong', {}, n.title), h('p', {}, n.text), deltaChips(n.deltas, c));
}

// ------------------------------------------------------------ situation

function objective(s) {
  const T = (m) => parseMonth(m);
  const o = (r) => s.regions[r].owner;
  if (s.seat === 'saratov') return ['Get back ashore', o('kurzeme') === 'RED' ? 'The Red Army holds the coast. The ship cannot wait for ever: find a way to land within a couple of months.' : 'You govern a ship. Keep your friends abroad, keep the army loyal, and wait for the Germans to overreach.'];
  if (s.flags.treaty) return ['Finish the job', 'The treaty is signed. See the turn out.'];
  if (s.t <= T('1918-12')) return ['Exist until spring', 'The Red Army is coming and you have almost no army. You will probably lose Rīga. Save men, money and rifles for what comes after.'];
  if (s.t <= T('1919-02')) return ['Hold the coast', 'Kurzeme is what is left. Keep it, raise an army, and watch your allies as closely as your enemies.'];
  if (o('riga') !== 'LV' && s.t < T('1919-08')) return ['Take back Rīga', 'Everyone wants the capital. It matters whose flag goes up, and who is still standing beside it afterwards.'];
  if (s.forces.wra > 1 || ['GER', 'WRA'].includes(o('zemgale'))) return ['See off the last Germans', 'There is still a German army at Jelgava, whatever it calls itself. Dig in at Rīga, and gather arms and friends.'];
  if (o('latgale') !== 'LV' && !s.flags.armistice) return ['Free Latgale', 'One region is missing. Soviet reserves are close to it, so choose the moment, and perhaps an ally.'];
  if (!s.flags.armistice) return ['Stop the war', 'You hold what you came for. Find a ceasefire.'];
  if (!s.flags.elected) return ['Let the people vote', 'The guns are quiet. Prepare for the election and for a proper peace.'];
  return ['Get it in writing', 'Turn the ceasefire into a treaty that recognises Latvia.'];
}

function advice(s, c) {
  const st = s.stats; const out = [];
  const b = monthlyBalance(s, c);
  const add = (w, who, text, go) => out.push({ w, who, text, go });
  if (s.office === 'pm') {
    if (st.conf < 24) add(99, 'Party whip', 'You no longer have a majority. If they vote tonight, you are out.', 'council');
    else if (st.conf < 38) add(80, 'Party whip', 'The council is restless. I would talk to it before it talks to itself.', 'council');
    if (st.treasury + b.net * s.span < 0) add(92, 'Finance Minister', 'We cannot pay everyone at the end of this turn. Print, borrow, or explain it to the army.', 'home');
    if (s.phase === 'act') {
      const worst = G.threats(s, c).sort((x, y) => x.hold - y.hold)[0];
      if (worst && worst.hold < 0.55) add(95, 'Commander of Defence', `As things stand we will ${worst.hold < 0.3 ? 'probably' : 'quite possibly'} lose ${c.regions[worst.region].name}. Trenches, warships, or every man we have: choose at least one.`, worst.region);
    }
    if (st.arms < st.men * 0.8) add(75, 'Quartermaster', `We have ${men(st.men - st.arms)} men with no rifle. London, Stockholm and other people’s barns are all worth asking.`, 'army');
    const best = Object.keys(s.regions).filter((r) => ['RED', 'WRA'].includes(s.regions[r].owner) && reachable(s, c, r)).map((r) => [r, offensiveOdds(s, c, r)]).sort((x, y) => y[1] - x[1])[0];
    if (best && best[1] > 0.55 && !s.orders.offensive && st.men > 0.6) add(78, 'Commander of Defence', `We could take ${c.regions[best[0]].name} now. I put it at ${percent(best[1])}.`, best[0]);
    if (['ally', 'withdrawing'].includes(s.stance) && s.t >= parseMonth('1919-02')) {
      const plot = s.flags.plot ?? 0;
      if (plot >= 45) add(88, 'Interior Minister', 'The German officers have stopped arguing with us. I do not like it. Someone is planning something for the spring.', 'council');
      else if (plot >= 25) add(55, 'Interior Minister', 'There is talk in the officers’ mess about a “more suitable” government. Only talk, so far.', 'council');
    }
  } else {
    const p = G.motionChance(s, c);
    add(70, 'Party secretary', p > 0.55 ? `The cabinet is wobbling. A motion of no confidence has about a ${percent(p)} chance.` : `The cabinet would survive a vote today. Your chance is about ${percent(p)}. Build up the party, and choose your moment.`, 'council');
  }
  if (st.food + b.food < 18) add(85, 'Supply Minister', 'The bread will not last. Requisition grain, or ask the Americans.', 'home');
  if (s.t >= parseMonth('1919-03') && !s.flags.did_land && s.office === 'pm') add(30, 'Agriculture Minister', 'We still have not said a word about land. The other side says little else.', 'home');
  if (st.morale < 32) add(60, 'Commander of Defence', 'The men are at the end of their strength. Soup would do more than speeches.', 'army');
  const calm = ['Nothing is on fire. I have checked twice.', 'A quiet morning. I have cancelled nothing, in case it was a trap.', 'Three petitions, two threats and a goose. The goose is for you.', 'All ministers are in the building, and two of them are speaking.', 'The telephone works. Nobody we want is on the other end of it.'];
  if (!out.length) add(1, 'Your secretary', calm[s.turn % calm.length], null);
  return out.sort((a, b2) => b2.w - a.w).slice(0, 3);
}

function situation(s, c, on) {
  const [title, text] = objective(s);
  const b = monthlyBalance(s, c);
  const threats = s.phase === 'act' ? G.threats(s, c) : [];
  return [
    h('section', { class: 'objective' }, h('h2', {}, title), h('p', {}, text)),
    threats.length ? h('section', {}, h('h3', {}, 'Expected attacks'), h('ul', { class: 'threats' }, threats.map((x) => h('li', {},
      h('button', { type: 'button', class: 'link', onclick: () => on.region(x.region) }, `${c.sides[x.side].name} against ${c.regions[x.region].name}`),
      h('span', { class: x.hold >= 0.65 ? 'good' : x.hold >= 0.4 ? 'warn' : 'bad' }, `${percent(x.hold)} to hold`))))) : null,
    h('section', {}, h('h3', {}, 'What your people say'), h('ul', { class: 'advice' }, advice(s, c).map((a) => h('li', {}, h('p', {}, a.text), h('span', { class: 'who' }, a.who),
      a.go && h('button', { type: 'button', class: 'link', onclick: () => (c.regions[a.go] ? on.region(a.go) : on.tab(a.go)) }, 'Show me'))))),
    h('section', {}, h('h3', {}, s.span > 1 ? 'Each month at this rate' : 'This month’s forecast'), h('dl', { class: 'ledger' },
      h('dt', {}, 'Taxes and customs'), h('dd', {}, `${signed(b.income, 1)} m`), h('dt', {}, 'Army and offices'), h('dd', {}, `${signed(-b.upkeep, 1)} m`),
      h('dt', {}, 'Food'), h('dd', { class: b.food < 0 ? 'bad' : 'good' }, signed(b.food, 1)))),
    s.election ? electionChart(s, c) : null,
  ];
}

export function electionChart(s, c) {
  const L = c.scenario.election.labels; const real = c.scenario.election.real;
  const rows = Object.entries(s.election.seats).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...rows.map((r) => r[1]), 57);
  return h('section', { class: 'election' }, h('h3', {}, `Constitutional Assembly, 150 seats, turnout ${s.election.turnout}%`),
    h('ul', {}, rows.map(([k, n]) => h('li', { class: k === s.party ? 'mine' : '' }, h('span', { class: 'e-name' }, L[k]), h('span', { class: 'e-bar' }, h('i', { style: { width: `${(n / max) * 100}%` } })), h('span', { class: 'e-n' }, String(n)), h('span', { class: 'e-real' }, real[k] ? `real: ${real[k]}` : '')))));
}

// ------------------------------------------------------------ departments

function army(s, c, on) {
  const st = s.stats;
  const armed = Math.min(1, st.arms / Math.max(st.men, 0.01));
  return [
    h('section', {}, h('h2', {}, 'The army'), h('p', { class: 'lede' }, `${men(st.men)} men, ${armed >= 1 ? 'all of them armed' : `${percent(armed)} of them armed`}. Morale is ${moodWord(st.morale)}.`),
      h('p', { class: 'small' }, 'Select a region on the map to dig in, attack, or make it the main front.')),
    s.orders.offensive && h('div', { class: 'order' }, h('span', {}, `Offensive ordered: ${c.regions[s.orders.offensive].name}, ${percent(offensiveOdds(s, c, s.orders.offensive))} chance.`), !s.flags.ordered && s.office === 'pm' && h('button', { type: 'button', class: 'link', onclick: on.cancelOffensive }, 'Call it off')),
    s.office === 'pm' ? actions(G.listActions(s, c, 'army'), on) : h('p', { class: 'small' }, 'The army answers to the cabinet, and you are not in it. From the opposition benches you can raise a volunteer company under Politics.'),
  ];
}
function home(s, c, on) {
  const b = monthlyBalance(s, c);
  return [
    h('section', {}, h('h2', {}, 'Home affairs'), h('p', { class: 'lede' }, `The public mood is ${moodWord(s.stats.people)}. The treasury holds ${s.stats.treasury.toFixed(1)} million roubles and ${b.net >= 0 ? 'gains' : 'loses'} ${Math.abs(b.net).toFixed(1)} a month.`),
      (s.flags.inflation ?? 0) > 12 && h('p', { class: 'small' }, 'Prices are climbing. Every new issue of notes is worth less than the last.')),
    s.office === 'pm' ? actions(G.listActions(s, c, 'home'), on) : h('p', { class: 'small' }, 'These are the cabinet’s decisions. It will make its own this turn.'),
  ];
}
function council(s, c, on) {
  const P = c.scenario.parties[s.party];
  const pm = s.office === 'pm';
  return [
    h('section', {}, h('h2', {}, pm ? 'The People’s Council' : 'The opposition benches'),
      h('p', { class: 'lede' }, pm ? `Confidence in your cabinet is ${moodWord(s.stats.conf)}. Below 24 the council may vote you out.` : `${s.cabinetName ? s.cabinetName[0].toUpperCase() + s.cabinetName.slice(1) : 'A rival cabinet'} is in office, and confidence in it is ${moodWord(s.stats.conf)}.`),
      h('p', { class: 'small' }, `${P.name} (${P.abbr}). Support: ${Math.round(s.stats.party)}, against a usual ${P.baseline}.`)),
    !pm && actions(G.listActions(s, c, 'bench'), on),
    actions(G.listActions(s, c, 'council'), on),
  ];
}

// ------------------------------------------------------------ places

const strength = (n) => (n < 0.6 ? 'very weak' : `about ${men(Math.round(n))} effective men`);

function region(s, c, id, on) {
  const r = c.regions[id]; const o = s.regions[id].owner;
  const force = { RED: s.forces.red, GER: s.forces.ger, WRA: s.forces.wra, EST: s.forces.est }[o];
  const attacks = s.phase === 'act' ? s.plan.filter((m) => m.target === id) : [];
  const list = G.listActions(s, c, 'region', id);
  const canFocus = s.phase === 'act' && s.office === 'pm' && (o === 'LV' && attacks.some((m) => HOSTILE.includes(m.side)));
  return [
    h('section', {}, h('h2', {}, r.name), h('p', { class: `holder ${o}` }, o === 'GER' && s.stance === 'withdrawing' ? 'German occupation troops, on their way home' : `Held by: ${c.sides[o].name}`), h('p', {}, r.about),
      o !== 'LV' && force !== undefined && h('p', { class: 'small' }, `${c.sides[o].name} in the whole country: ${strength(force)}.`),
      s.regions[id].fort > 0 && h('p', { class: 'small' }, `Fortified, level ${s.regions[id].fort} of 3.`)),
    attacks.map((m) => h('p', { class: 'order' }, `${c.sides[m.side].name} ${m.side === 'RED' || m.side === 'WRA' ? 'is expected to attack' : 'plans to attack'} here with ${strength(m.power)}.`)),
    o === 'GER' && ['ally', 'truce'].includes(s.stance) && s.office === 'pm' && h('p', { class: 'small' }, 'Attacking German troops ends whatever understanding you have with them, even if you call it off.'),
    canFocus && h('button', { type: 'button', class: `focus-btn ${s.focus === id ? 'on' : ''}`, 'aria-pressed': String(s.focus === id), onclick: () => on.focus(id) }, s.focus === id ? 'This is the main front. Release the reserves' : 'Make this the main front (free)'),
    s.office === 'pm' ? actions(list, on) : h('p', { class: 'small' }, 'The cabinet commands the army.'),
  ];
}

function country(s, c, id, on) {
  const k = c.countries[id]; const v = Math.round(s.rel[id]);
  return [
    h('section', {}, h('h2', {}, k.name), h('div', { class: 'relation' }, h('div', { class: 'rel-track', role: 'img', 'aria-label': `Relations ${v} on a scale from −100 to 100` }, h('i', { class: v >= 0 ? 'pos' : 'neg', style: v >= 0 ? { left: '50%', width: `${v / 2}%` } : { left: `${50 + v / 2}%`, width: `${-v / 2}%` } })), h('span', {}, `${relWord(v)}, ${signed(v)}`)),
      h('p', {}, k.about),
      id === 'britain' && (s.flags.fleetUntil ?? 0) >= s.t && h('p', { class: 'order' }, `The squadron is on station until the end of ${label(s.flags.fleetUntil)}.`),
      s.office !== 'pm' && h('p', { class: 'small' }, 'Out of office you can still travel as a private citizen.')),
    actions(G.listActions(s, c, `country:${id}`), on),
  ];
}

export function renderPanel(s, c, view, on) {
  const p = view.panel;
  let body;
  if (p.type === 'region') body = region(s, c, p.id, on);
  else if (p.type === 'country') body = country(s, c, p.id, on);
  else body = { situation, army, home, council }[p.id](s, c, on);
  const inTab = p.type === 'tab';
  return h('div', { class: 'panel-inner' },
    h('nav', { class: 'tabs', 'aria-label': 'Departments' }, TABS.map(([id, name]) => h('button', { type: 'button', 'aria-current': inTab && p.id === id ? 'page' : null, onclick: () => on.tab(id) }, name))),
    h('div', { class: 'panel-body', tabindex: '-1' }, note(view, c), body),
  );
}
export { heldBy };
