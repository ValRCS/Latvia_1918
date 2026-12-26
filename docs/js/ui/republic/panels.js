// The desk beside the map in the parliamentary years.
import { h } from '../dom.js';
import { trends } from '../trends.js';
import * as G from '../../engine/republic/turn.js';
import * as P from '../../engine/republic/parliament.js';
import { LINES, income, lineEffect } from '../../engine/republic/economy.js';
import { cabinetSeats, majority } from '../../engine/republic/lang.js';
import { label, monthOf, parseMonth, yearOf } from '../../engine/calendar.js';
import { oddsWord, percent, relWord, signed } from '../format.js';
import { hemicycle, swatch } from './chamber.js';
import { coins, describe, moodOf, NAMES } from './words.js';

export const TABS = [['situation', 'Situation'], ['parliament', 'Saeima'], ['projects', 'Projects'], ['abroad', 'Abroad'], ['budget', 'Budget']];
const TAB_IDS = TABS.map(([id]) => id);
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
  const cost = [ap ? `${ap} ${ap === 1 ? 'decision' : 'decisions'}` : 'free', x.cost ? coins(x.cost) : null].filter(Boolean).join(' + ');
  return h('button', { class: 'action', type: 'button', 'data-action': x.target ? `${a.id}:${x.target}` : a.id, disabled: !x.enabled, onclick: () => on.act(a.id, x.target) },
    h('span', { class: 'action-top' }, h('strong', {}, text ?? a.label), h('span', { class: 'cost' }, cost)),
    (desc ?? a.desc) && h('span', { class: 'action-desc' }, desc ?? a.desc),
    x.enabled ? (x.odds !== null && h('span', { class: 'odds' }, `${oddsWord(x.odds)}, ${percent(x.odds)}`)) : h('span', { class: 'why' }, x.reason));
}
const actions = (list, on) => h('div', { class: 'actions' }, list.map((x) => button(x, on)));

export function note(view, c) {
  const n = view.note;
  if (!n) return null;
  return h('div', { class: `note ${n.won ? '' : 'failed'}`, role: 'status' }, h('strong', {}, n.title), h('p', {}, n.text), chips(n.deltas, c), n.record && h('p', { class: 'note-record' }, h('b', {}, 'In reality. '), n.record));
}
const bar = (name, x, title) => h('li', { title }, h('span', {}, name), h('span', { class: 'mini' }, h('i', { class: x < 32 ? 'low' : '', style: { width: `${Math.round(x)}%` } })), h('b', {}, String(Math.round(x))));

// ------------------------------------------------------------ situation

export function objective(s) {
  if (s.t >= T('1934-05')) return ['One more night', 'It is warm. The windows of the Saeima are open, and you can hear them arguing from across the park.'];
  if (s.t >= T('1934-03')) return ['A quiet spring', 'Estonia has closed its parliament. Yours is debating how to be stronger. Turns last a month now. Look twice at everybody who salutes you.'];
  if (s.t >= T('1933-07')) return ['Hold it together', 'The worst of the crisis is over, and people are in no mood to be told so. Whatever you want to have finished, finish it by spring.'];
  if (s.t >= T('1930-07')) return ['Get through the crisis', 'Trade and work will go on sinking until 1933. Keep a reserve, feed the towns, and mind the young men who are never at a loss for somebody to blame.'];
  if (s.t >= T('1928-07')) return ['Mend the roof', 'These are good years, whatever the rain is doing. A full reserve and finished work are worth more than another promise.'];
  if (s.t >= T('1925-07')) return ['Finish something', 'Everybody has begun a great many things. What is finished stays finished, whoever is in office next year.'];
  if ((s.projects.lats ?? 0) < 3 && s.t >= T('1921-01')) return ['Money that means something', 'Prices climb every month until the paper roubles are gone. Get the new currency through, settle the farms, and keep fifty-one per cent of the room behind you.'];
  if (s.t < T('1921-01')) return ['Learn to count', 'The war was won by soldiers. The peace will be won by whoever can add up to a majority. Partners want their promises kept, and the first budget comes in January.'];
  return ['Build the country', 'Land, schools, tracks, treaties. Each takes several steps, and your cabinet will probably not live to see them all. Begin with what your partners are waiting for.'];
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
    if (short > 0 && !P.lastSpring(s)) add(96, 'Party whip', `We are ${short} ${short === 1 ? 'seat' : 'seats'} short of a majority. Every vote is a coin in the air. ${doable(s, c, 'parliament', 'reshuffle') ? 'Find somebody who is not busy.' : 'I am counting the friends we have outside.'}`, ['Go to the Saeima', 'parliament']);
    else if (p > 0.22) add(84, 'Party whip', `I put it at ${percent(p)} that we lose a vote in the coming months. ${s.t - s.cabinet.since > 24 ? 'We have been here too long to be loved.' : 'I would talk to people.'}`, ['See why', 'parliament']);
    const cold = s.cabinet.in.filter((id) => id !== s.bloc && s.blocs[id].mood < 36).sort((a, b) => s.blocs[a].mood - s.blocs[b].mood)[0];
    if (cold && !P.lastSpring(s)) add(90, 'Party whip', `${cap(S.blocs[cold].name)} have stopped laughing at your jokes. They will be next to leave.`, ['Invite them to dinner', 'parliament']);
    for (const [id, list] of Object.entries(s.cabinet.promises)) for (const q of list) if (q.type === 'project') {
      const left = (s.projects[q.project] ?? 0) < S.projects[q.project].steps;
      if (left && (s.flags.movedAt?.[q.project] ?? -99) < s.t - (monthOf(s.t) === 7 ? 6 : 0) && doable(s, c, 'project', 'project', q.project)) add(monthOf(s.t) === 7 ? 86 : 58, 'Your secretary', `You promised ${S.blocs[id].name} progress this year on “${S.projects[q.project].name}”. ${monthOf(s.t) === 7 ? 'The year is running out.' : 'It is still early. They are already asking.'}`, ['Go to Projects', 'projects']);
    }
    if (st.money >= 4 && next) add(56, 'Finance Minister', `There are ${coins(Math.floor(st.money))} in the reserve, doing nothing. Money likes to be a railway.`, [`Build in ${next[1].name}`, next[0]]);
    if (st.money < 1) add(s.t >= T('1930-01') ? 88 : 62, 'Finance Minister', 'The reserve is empty. If anything goes wrong now, we shall have to be charming about it.', doable(s, c, 'country:britain', 'gb-loan') && ['Try the City of London', 'britain'], ['See the budget', 'budget']);
  } else if (s.office === 'opposition' && !P.lastSpring(s)) {
    const m = G.motionChance(s); const seen = P.askChance(s, c, 'motion');
    add(80, 'Party secretary', m > 0.42 ? `The cabinet is wobbling. A vote of no confidence has a ${percent(m)} chance, and if it falls the President would turn to us, ${percent(seen)}.` : `The cabinet would survive a vote today (${percent(m)}). Tour the country, make friends for later, and wait for it to do something stupid.`, ['Go to the Saeima', 'parliament']);
  } else if (s.office === 'minister') {
    add(74, 'Your deputy', `The ${S.ministries[s.cabinet.ministry].name} desk is yours. Laws from your own ministry pass most easily. The rest you can sponsor, and hope.`, ['Go to Projects', 'projects']);
    if (s.cabinet.strength < 32 && !P.lastSpring(s)) add(82, 'Your deputy', 'This cabinet will not see the winter. One could stay loyal to the end, or leave in time to be asked back.', ['Go to the Saeima', 'parliament']);
  }
  if ((s.projects.lats ?? 0) < 3 && s.t >= T('1921-01')) add(s.t >= T('1922-01') ? 87 : 66, 'Finance Minister', 'Prices have gone up while I was writing this. We need the new currency.', doable(s, c, 'project', 'project', 'lats') && ['Push it through', 'projects']);
  const worst = LINES.slice().sort((a, b) => st[a] - st[b])[0];
  const who = { farms: ['Agriculture Minister', 'The farms are going under. They will take us with them, slowly, and then at an election.'], schools: ['Education Minister', 'The schools are cold and the teachers are leaving. In ten years we shall notice.'], army: ['Commander of Defence', 'I have more generals than boots. I mention it for the record.'], towns: ['Welfare Minister', 'There are families living in tram depots. They vote.'], trade: ['Railway Director', 'Nothing is moving. It is very peaceful in the harbour.'] };
  if (st[worst] < 32) add(70, who[worst][0], who[worst][1], ['See the budget', 'budget']);
  if (st.trust < 34) add(76, 'Speaker of the Saeima', 'They have begun to laugh when I ring the bell. One can lose a parliament long before anybody closes it.', ['Defend it', 'parliament']);
  if (lost && (s.flags.q ?? 0) > 0 && s.t < T('1933-01')) add(40, 'Foreign Minister', `The matter of ${lost} is still open: ${s.flags.q} of the four locks. We wait for an occasion.`);
  if (s.phase === 'act' && s.turn > 3 && s.t - (s.flags.lastAbroad ?? T('1920-09')) > 24 && openAbroad(s, c) > 2) add(42, 'Foreign Minister', 'Nobody abroad has heard from us for two years. One embassy has let the garden go.', ['See who will talk', 'abroad']);
  if (s.t >= T('1929-07') && s.t < T('1930-07') && st.money < 4) add(64, 'Finance Minister', 'The Americans say that it is only a correction. My uncle used to say that about his drinking. I should like a bigger reserve.', ['See the budget', 'budget']);
  if ((s.flags.thunder ?? 0) > 14 && s.t < T('1934-05')) add(68, 'Interior Minister', 'The boys in grey shirts are more than they were. I have stopped finding them funny.', ['Go to the Saeima', 'parliament']);
  const calm = ['Nothing is on fire. In this building that counts as policy.', 'Two deputations, a brass band, and a man who says that he is owed a bridge.', 'All your ministers are at their desks, and one of them is at yours.', 'The umbrella stand is full. The attendant says that is a good sign.', 'I have moved your eleven o’clock to next year. He did not seem surprised.', 'It is a fine morning. The opposition has been in to say that it was their idea.'];
  if (!out.length) add(1, 'Your secretary', calm[s.turn % calm.length]);
  return out.sort((a, b) => b.w - a.w).slice(0, 3);
}

function situation(s, c, on) {
  const [title, text] = objective(s);
  return [
    h('section', { class: 'objective' }, h('h2', {}, title), h('p', {}, text)),
    s.turn === 1 && s.phase === 'act' && h('section', { class: 'first' }, h('h3', {}, 'Your first months'), h('p', {}, `You have ${s.ap} decisions until the New Year. Spend them on `, inline('Projects', 'projects', ',', c, on), ' on your partners in the ', inline('Saeima', 'parliament', ',', c, on), ' on other countries ', inline('Abroad', 'abroad', ',', c, on), ' or select a region on the map and spend a week there. Building in the regions starts next year. Money is counted in coins and handed out once a year, in the ', inline('Budget', 'budget', '.', c, on))),
    h('section', {}, h('h3', {}, 'What your people say'), h('ul', { class: 'advice' }, advice(s, c).map((a) => h('li', {}, h('p', {}, a.text), h('span', { class: 'who' }, a.who), a.links.map(([t, target]) => goLink(t, target, c, on)))))),
    h('section', {}, h('h3', {}, 'The health of the republic'), h('ul', { class: 'bars' },
      bar(NAMES.trust, s.stats.trust, 'Whether people would miss the Saeima if it were gone. It falls with every short-lived cabinet, broken promise and rule by decree.'),
      bar(NAMES.recog, s.stats.recog, 'How seriously other countries take Latvia'), bar(NAMES.fair, s.stats.fair, 'How the Germans, Jews, Russians, Poles and others fare'))),
    course(s),
  ];
}
/** How the campaign has gone, on the desk and on the last page. */
export const course = (s, o) => trends(s, [...LINES, 'people', 'party'].map((key) => ({ name: { people: 'Public mood', party: 'Your party' }[key] ?? NAMES[key], key })), { title: 'How it has gone since 1920', pm: 'You governed', minister: 'You were a minister', mark: { at: T('1930-07'), text: 'The world crisis arrives' } }, o);

// ------------------------------------------------------------ Saeima

function promiseLine(s, c, p) {
  const S = c.scenario;
  const text = p.type === 'line' ? `${p.min} coins a year for ${S.lines[p.line].name.toLowerCase()}` : p.type === 'project' ? `yearly progress on “${S.projects[p.project].name}”` : `a ministry (costs a coin a year)`;
  const state = p.type === 'ministry' ? 'given' : p.kept === null ? 'promised' : p.kept ? 'kept so far' : 'broken';
  return h('span', { class: `promise ${p.kept === false ? 'bad' : ''}` }, `${cap(text)}: ${state}`);
}
function parliament(s, c, on) {
  const S = c.scenario;
  const pm = s.office === 'pm';
  const seats = Object.fromEntries(Object.entries(s.blocs).map(([k, b]) => [k, b.seats]));
  const mine = cabinetSeats(s);
  const name = s.chamber.no === 0 ? 'The Constitutional Assembly' : `The ${['first', 'second', 'third', 'fourth'][s.chamber.no - 1]} Saeima`;
  const p = pm ? P.risk(s, c) : null;
  return [
    h('section', {}, h('h2', {}, name),
      hemicycle(c, seats, { inside: s.cabinet?.in ?? [], centre: `${mine} / ${s.chamber.size}`, under: `majority is ${majority(s)}`, own: s.bloc }),
      h('p', { class: 'lede' }, pm ? `Your cabinet has sat since ${label(s.cabinet.since)}.` : s.office === 'minister' ? `You are ${S.ministries[s.cabinet.ministry].title} in a cabinet led by ${S.blocs[s.cabinet.head].name}.` : `${cap(S.blocs[s.cabinet.head].name)} lead the cabinet, since ${label(s.cabinet.since)}.`)),
    pm && P.lastSpring(s) && h('section', { class: 'risk' }, h('h3', {}, 'Nobody is trying to bring you down'), h('p', {}, 'There has been no motion of no confidence for weeks. In fourteen years that has never happened before. The people who used to move them are busy with something else.')),
    pm && !P.lastSpring(s) && h('section', { class: 'risk' }, h('h3', {}, `Chance of losing office ${s.span >= 4 ? 'this half-year' : 'this turn'}: `, h('b', { class: p > 0.3 ? 'bad' : p > 0.16 ? 'warn' : 'good' }, percent(p))),
      h('dl', { class: 'ledger' }, P.riskParts(s, c).map(([t, x]) => [h('dt', {}, t), h('dd', {}, `${signed(Math.round(x * 100))}%`)]))),
    !pm && P.lastSpring(s) && h('section', {}, h('h3', {}, 'Nobody is trying to bring it down'), h('p', {}, 'There has been no motion of no confidence for weeks. In fourteen years that has never happened before.')),
    !pm && !P.lastSpring(s) && h('section', {}, h('h3', {}, 'If this cabinet fell'), h('p', {}, `A vote of no confidence would carry with a chance of ${percent(G.motionChance(s))}. The President would then ask you first, ${percent(P.askChance(s, c, 'motion'))}.`), h('p', { class: 'small' }, `The cabinet’s grip is ${s.cabinet.strength >= 60 ? 'firm' : s.cabinet.strength >= 40 ? 'fair' : s.cabinet.strength >= 25 ? 'loose' : 'gone'}. ${s.office === 'opposition' ? 'The longer you are out, the more likely he is to turn to you.' : ''}`)),
    h('section', {}, h('h3', {}, 'The parties and what they think of you'), h('ul', { class: 'blocs' }, S.order.filter((id) => s.blocs[id].seats > 0).map((id) => {
      const b = s.blocs[id]; const own = id === s.bloc; const inside = s.cabinet?.in.includes(id);
      const dine = !own && G.listActions(s, c, 'bloc', id)[0];
      return h('li', { class: inside ? 'inside' : '' }, swatch(id),
        h('div', {}, h('div', { class: 'bloc-top' }, h('strong', {}, cap(S.blocs[id].short)), h('span', {}, `${b.seats} ${b.seats === 1 ? 'seat' : 'seats'}`)),
          h('p', { class: 'small' }, own ? `Your party. An election today would give you about ${Math.round(s.stats.party)} seats in a hundred.` : id === 'red' ? S.blocs[id].about : [`${inside ? 'In the cabinet. ' : ''}${cap(moodOf(b.mood))} (${Math.round(b.mood)}). `, inside ? '' : S.blocs[id].about]),
          pm && inside && !own && (s.cabinet.promises[id] ?? []).map((q) => promiseLine(s, c, q)),
          dine && id !== 'red' && h('button', { type: 'button', class: 'dine', 'data-action': `dinner:${id}`, disabled: !dine.enabled, title: dine.reason ?? 'One decision. They will think better of you.', onclick: () => on.act('dinner', id) }, dine.enabled ? 'Invite to dinner (1 decision)' : dine.reason.startsWith('Again') ? `Dined. ${dine.reason}` : 'Invite to dinner')));
    }))),
    actions(G.listActions(s, c, 'parliament'), on),
  ];
}

// ------------------------------------------------------------ projects

const pips = (n, of) => h('span', { class: 'pips', role: 'img', 'aria-label': `${n} of ${of} steps` }, Array.from({ length: of }, (_, i) => h('i', { class: i < n ? 'on' : '' })));
function projects(s, c, on) {
  const S = c.scenario;
  const list = Object.entries(S.projects).map(([id, p]) => ({ id, p, n: s.projects[id] ?? 0, x: G.listActions(s, c, 'project', id)[0] }));
  const open = list.filter((x) => x.n < x.p.steps).sort((a, b) => (b.x.enabled - a.x.enabled) || b.n / b.p.steps - a.n / a.p.steps);
  const done = list.filter((x) => x.n >= x.p.steps);
  const promised = new Set(s.office === 'pm' ? Object.values(s.cabinet.promises).flat().filter((q) => q.type === 'project').map((q) => q.project) : []);
  const names = (ids) => ids.map((b) => S.blocs[b].short).join(', ');
  return [
    h('section', {}, h('h2', {}, 'Projects'), h('p', { class: 'lede' }, s.office === 'pm' ? 'Each decision moves one project one step. The Saeima can digest two bills in half a year, whoever brings them.' : 'You are not head of government, so you can only sponsor a bill and hope. The cabinet has its own favourites.'),
      h('p', { class: 'small' }, 'Steps that are taken stay taken, whoever governs next.')),
    h('ul', { class: 'projects' }, open.map(({ id, p, n, x }) => h('li', { class: promised.has(id) ? 'promised' : '' },
      h('div', { class: 'bloc-top' }, h('strong', {}, p.name), pips(n, p.steps)),
      h('p', { class: 'action-desc' }, p.desc),
      h('p', { class: 'small' }, promised.has(id) && h('b', { class: 'warn' }, 'Promised to a partner. '), p.likes?.length ? `Pleases ${names(p.likes)}. ` : '', p.dislikes?.length ? `Annoys ${names(p.dislikes)}.` : ''),
      button(x, on, { label: n === 0 ? 'Begin' : n === p.steps - 1 ? 'Finish it' : 'Next step', desc: '' })))),
    done.length > 0 && h('section', {}, h('h3', {}, 'Finished'), h('ul', { class: 'done' }, done.map(({ p }) => h('li', {}, p.name)))),
    h('section', {}, h('h3', {}, 'Built in the regions'), h('ul', { class: 'done links' }, Object.entries(c.regions).map(([id, r]) => h('li', {}, goLink(`${r.name}: ${r.work.name}`, id, c, on), s.regions[id].owner === 'LV' ? pips(s.regions[id].works, 3) : h('span', { class: 'bad' }, 'lost'))))),
  ];
}

// ------------------------------------------------------------ budget

export const arrow = (d) => (d > 0.6 ? 'rising' : d < -0.6 ? 'falling' : 'steady');
function budget(s, c) {
  const S = c.scenario; const B = s.budget; const inc = income(s, c);
  return [
    h('section', {}, h('h2', {}, 'The budget'), h('p', { class: 'lede' }, `This is how the money was shared out ${B.year === yearOf(s.t) ? `for ${B.year}` : 'last time'}. ${s.t < T('1934-01') ? `The next budget comes in January ${yearOf(s.t) + 1}${s.office === 'pm' ? ', if you are still here' : ', and whoever is in office will write it'}.` : 'There is no next one yet.'}`),
      h('p', { class: 'small' }, 'One coin is about 16 million lats, a tenth of a year’s spending. An average figure needs two coins a year to stand still. A high one needs more.')),
    h('table', { class: 'lines' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, ''), h('th', { scope: 'col' }, 'Coins'), h('th', { scope: 'col' }, 'Now'), h('th', { scope: 'col' }, ''))),
      h('tbody', {}, LINES.map((k) => { const d = lineEffect(s.stats[k], B.lines[k]); return h('tr', {}, h('th', { scope: 'row' }, S.lines[k].name, h('small', {}, S.lines[k].hint)), h('td', {}, coinRow(B.lines[k])), h('td', {}, String(Math.round(s.stats[k]))), h('td', { class: d > 0.6 ? 'good' : d < -0.6 ? 'bad' : '' }, arrow(d))); }))),
    h('section', {}, h('h3', {}, 'What would come in today'), h('dl', { class: 'ledger' }, inc.rows.map(([t, x]) => [h('dt', {}, t), h('dd', { class: x < 0 ? 'bad' : '' }, signed(x))]), h('dt', {}, h('b', {}, 'Coins for the year')), h('dd', {}, String(inc.total)), h('dt', {}, 'Already in the reserve'), h('dd', {}, String(Math.floor(s.stats.money))))),
  ];
}
export const coinRow = (n) => h('span', { class: 'coins', role: 'img', 'aria-label': coins(n) }, Array.from({ length: n }, () => h('i', {})), n === 0 ? '–' : null);

// ------------------------------------------------------------ places

function abroad(s, c, on) {
  return [
    h('section', {}, h('h2', {}, 'Abroad'), h('p', { class: 'lede' }, s.office === 'opposition' ? 'Out of office you can still travel as a private citizen, and be given lunch.' : `Eight governments, and none of them wakes up thinking about Latvia. Dealing with them uses the same decisions as everything else. You have ${s.ap} left.`)),
    h('ul', { class: 'countries' }, Object.entries(c.countries).map(([id, k]) => {
      const v = Math.round(s.rel[id]);
      const n = G.listActions(s, c, `country:${id}`).filter((x) => x.enabled).length;
      return h('li', {}, h('button', { type: 'button', 'data-open': id, onclick: () => on.country(id) },
        h('span', { class: 'action-top' }, h('strong', {}, k.name), h('span', { class: `rel ${v >= 10 ? 'good' : v <= -10 ? 'bad' : ''}` }, `${relWord(v)}, ${signed(v)}`)),
        h('span', { class: 'action-desc' }, k.offers), h('span', { class: 'open' }, n === 0 ? 'Nothing to do now' : n === 1 ? '1 option now' : `${n} options now`)));
    })),
  ];
}
function country(s, c, id, on) {
  const k = c.countries[id]; const v = Math.round(s.rel[id]);
  const near = { estonia: 'baltic', lithuania: 'baltic', russia: 'moscow' }[id];
  return [
    h('section', {}, h('button', { type: 'button', class: 'link back', onclick: () => on.tab('abroad') }, 'All countries'), h('h2', {}, k.name), h('div', { class: 'relation' }, h('div', { class: 'rel-track', role: 'img', 'aria-label': `Relations ${v} on a scale from −100 to 100` }, h('i', { class: v >= 0 ? 'pos' : 'neg', style: v >= 0 ? { left: '50%', width: `${v / 2}%` } : { left: `${50 + v / 2}%`, width: `${-v / 2}%` } })), h('span', {}, `${relWord(v)}, ${signed(v)}`)),
      h('p', {}, k.about),
      id === 'russia' && s.lost && h('p', { class: 'order' }, `It holds ${c.regions[s.lost].name}. ${s.flags.q ? `You have opened ${s.flags.q} of four locks.` : 'Nobody has yet found a way to bring it up.'}`),
      near && h('p', { class: 'small' }, 'See also ', goLink(c.scenario.projects[near].name, 'projects', c, on), ' under Projects.')),
    actions(G.listActions(s, c, `country:${id}`), on),
  ];
}
function region(s, c, id, on) {
  const r = c.regions[id]; const x = s.regions[id]; const w = r.work;
  const list = G.listActions(s, c, 'region', id);
  const build = list.find((a) => a.action.id === 'work');
  if (x.owner !== 'LV') return [h('section', {}, h('h2', {}, r.name), h('p', { class: `holder ${x.owner}` }, 'Held by Soviet Russia since the war'), h('p', {}, r.about), h('p', { class: 'small' }, 'The army cannot bring it back. Four things would have to go right, years apart: a clause, a hearing, a commission and a bargain. When an occasion comes, it will be on your desk.'), s.flags.q ? h('p', { class: 'order' }, `${s.flags.q} of four locks opened.`) : null)];
  return [
    h('section', {}, h('h2', {}, r.name), h('p', {}, r.about)),
    h('section', { class: 'work' }, h('div', { class: 'bloc-top' }, h('strong', {}, w.name), pips(x.works, 3)), h('p', { class: 'action-desc' }, x.works >= 3 ? 'Finished, and in use.' : w.desc),
      x.works < 3 && (build ? button(build, on, { label: x.works === 0 ? 'Begin building' : x.works === 2 ? 'Finish it' : 'Go on building', desc: '' }) : h('p', { class: 'small' }, 'Only a head of government can order it.')),
      x.works >= 3 && h('p', { class: 'note-record' }, h('b', {}, 'In reality. '), w.record)),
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
    h('nav', { class: 'tabs', 'aria-label': 'Departments' }, TABS.map(([id, name]) => h('button', { type: 'button', 'aria-current': tab === id ? 'page' : null, onclick: () => on.tab(id) }, name))),
    h('div', { class: 'panel-body', tabindex: '-1' }, note(view, c), body));
}
