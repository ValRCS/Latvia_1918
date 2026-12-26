// Everything that opens on top of the map: dispatches, the newspaper, the ending, help and menu.
import { h } from './dom.js';
import { label, MONTHS } from '../engine/calendar.js';
import { oddsWord, percent, men, STAT_NAMES } from './format.js';
import { deltaChips, electionChart } from './panels.js';
import { continuation } from '../engine/chapters.js';
import { belt, MEANING } from './belt.js';
import { storageWorks } from './save.js';

const monthName = (key) => { const [y, m] = key.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };
const fillText = (t, s) => t.replace('{mySeats}', String(s.flags.mySeats ?? 0));
const price = (o) => (o.cost ? h('span', { class: 'price' }, `${o.cost} ${o.cost === 1 ? 'coin' : 'coins'} from the reserve`) : null);

/** G is the chapter's turn engine. odds: how to show the chances of an option, if not as one figure. */
export function eventSheet(s, c, on, G, { odds = null } = {}) {
  const e = G.currentEvent(s, c);
  const mine = G.mine ? G.mine(s, e) : s.office === 'pm' || e.personal;
  const opts = G.eventOptions(s, e, c);
  const lean = s.leanings[e.id];
  const leaning = e.options.find((o) => o.id === lean);
  const oddsLine = (o) => o.odds !== null && h('span', { class: 'odds' }, `${oddsWord(o.odds)}, ${percent(o.odds)}`);
  return h('article', { class: 'telegram' },
    h('header', {}, h('span', {}, e.place), e.date && h('span', {}, e.date)),
    h('h2', { id: 'sheet-title' }, e.title),
    e.text.map((t) => h('p', {}, fillText(t, s))),
    e.voices?.length ? h('ul', { class: 'voices' }, e.voices.map(([who, says]) => h('li', {}, h('q', {}, says), h('span', {}, who)))) : null,
    mine
      ? h('div', { class: 'options' }, opts.map((x) => h('button', { type: 'button', disabled: !x.enabled, 'data-option': x.option.id, onclick: () => on.decide(x.option.id) }, h('strong', {}, x.option.label), h('span', { class: 'hint' }, x.enabled ? x.option.hint : x.why ?? 'Not possible as things stand.'), x.enabled && price(x.option), x.enabled && (odds ? odds(x) : oddsLine(x)))))
      : h('div', { class: 'options opposition' },
        h('p', { class: 'leaning' }, 'This is the cabinet’s decision. It is leaning towards: ', h('strong', {}, leaning.label), '.'),
        h('button', { type: 'button', 'data-stance': 'back', onclick: () => on.respond('back') }, h('strong', {}, 'Stand with the cabinet'), h('span', { class: 'hint' }, 'Steadies the government. You share the credit, or the blame.')),
        h('button', { type: 'button', 'data-stance': 'denounce', onclick: () => on.respond('denounce') }, h('strong', {}, 'Denounce it'), h('span', { class: 'hint' }, 'Weakens the government. Pays off if things go badly.')),
        opts.filter((x) => x.option.id !== lean && x.enabled).map((x) => h('button', { type: 'button', 'data-stance': 'lobby', onclick: () => on.respond('lobby', x.option.id) }, h('strong', {}, `Lobby for: ${x.option.label}`), h('span', { class: 'hint' }, x.option.hint), h('span', { class: 'odds' }, `${oddsWord(G.lobbyChance(s, c))} they listen, ${percent(G.lobbyChance(s, c))}`)))));
}

export function outcomeSheet(s, c, out, on, { chips = deltaChips(out.deltas, c), extra = null } = {}) {
  const e = out.event;
  let lead = null;
  if (out.stance === 'back') lead = 'You stood with the cabinet.';
  if (out.stance === 'denounce') lead = 'You denounced the decision. The cabinet went ahead.';
  if (out.stance === 'lobby') lead = out.swayed ? 'The cabinet took your advice.' : 'The cabinet heard you out, and did what it was going to do.';
  return h('article', { class: 'telegram outcome' },
    h('header', {}, h('span', {}, e.place), out.option.historical && h('span', { class: 'stamp' }, 'As in history')),
    h('h2', { id: 'sheet-title' }, out.option.label),
    lead && h('p', { class: 'leaning' }, lead),
    out.risky && h('p', { class: out.won ? 'won' : 'lost' }, out.won ? 'It worked.' : 'It did not work.'),
    h('p', {}, out.text),
    chips,
    extra ?? (e.id === 'election' && s.election && electionChart(s, c)),
    e.archive ? h('aside', { class: 'record' }, h('h3', {}, 'What the record shows'), h('p', {}, e.archive)) : h('p', { class: 'invented' }, 'This episode is invented, but typical of the time.'),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closeOutcome }, { event: 'Next dispatch', talks: 'To the coalition talks', budget: 'To the budget' }[s.phase] ?? 'To the map')));
}

const WAR_ROWS = [['men', (x) => men(x)], ['arms', (x) => men(x)], ['treasury', (x) => `${x.toFixed(0)} m`], ['food', (x) => x.toFixed(0)], ['people', (x) => x.toFixed(0)], ['conf', (x) => x.toFixed(0)]];
export function paperSheet(s, c, on, { rows = WAR_ROWS, names = STAT_NAMES, during = 'this month', plain = false, more = null } = {}) {
  const p = s.paper; const N = c.news;
  const isPm = s.office === 'pm';
  return h('article', { class: `paper ${p.bare ? 'bare' : ''}` },
    h('header', { class: 'masthead' }, h('p', { class: 'folio' }, h('span', {}, `No. ${p.no}`), h('span', {}, `${p.place}, ${p.date}`), h('span', {}, 'Price: what you have')), h('h1', { id: 'sheet-title' }, N.title), h('p', { class: 'tagline' }, p.tagline ?? N.tagline)),
    h('div', { class: 'lead' }, h('h2', {}, p.lead.head), h('p', {}, p.lead.body)),
    h('div', { class: 'columns' }, p.items.map((i) => h('section', { class: `k-${i.kind}` }, h('h3', {}, i.head), h('p', {}, i.body))),
      p.cabinet.length ? h('section', {}, h('h3', {}, 'FROM THE CABINET OFFICE'), h('p', {}, `Ministers were busy ${during} with the following: ${p.cabinet.map((x) => (plain ? x : x[0].toLowerCase() + x.slice(1))).join('; ')}.`)) : null,
      p.world.length ? h('section', { class: 'world' }, h('h3', {}, 'FROM ABROAD'), p.world.map((w) => h('p', {}, w))) : null,
      p.voice && h('section', { class: 'voice' }, h('h3', {}, 'OTHERS WRITE'), h('p', {}, p.voice.text), h('p', { class: 'by' }, p.voice.from))),
    h('div', { class: 'below' },
      h('aside', { class: 'record' }, h('h3', {}, 'What the record shows'), p.archive.map((a) => h('p', {}, h('strong', {}, `${monthName(a.month)}. `), a.text)), p.archive.length === 0 && h('p', {}, 'No entry.')),
      h('table', { class: 'change' }, h('caption', {}, 'The state of the state'), h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, ''), h('th', { scope: 'col' }, 'Before'), h('th', { scope: 'col' }, 'Now'))),
        h('tbody', {}, rows.map(([k, f]) => h('tr', {}, h('th', { scope: 'row' }, k === 'conf' && !isPm ? 'Cabinet’s majority' : names[k]), h('td', {}, f(p.before[k])), h('td', { class: f(p.after[k]) === f(p.before[k]) ? '' : p.after[k] > p.before[k] ? 'up' : 'down' }, f(p.after[k])))), more))),
    h('p', { class: 'fiction' }, N.note ?? 'Republikas Rīts is an invented newspaper reporting your campaign. “From abroad” and “What the record shows” are real history.'),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closePaper }, s.over ? 'See how it ends' : 'Fold the paper')));
}

/** Can this Latvia go on to the next chapter? */
function onward(s, c, on) {
  const next = c.chapters.find((x) => x.id === c.chapter.next);
  const { ok, missing } = continuation(s, c);
  return h('section', { class: `onward ${ok ? 'ok' : ''}` }, h('h2', {}, ok ? 'This Latvia goes on' : 'This Latvia ends here'),
    ok ? [h('p', {}, `The next chapter is ${next.title}, ${next.years}. This Latvia can go into it, borders, promises and grudges included. Your result is kept in this browser, but browsers forget, so save the campaign to a file as well.`), h('button', { type: 'button', class: 'primary', onclick: () => on.goOn(s) }, `Go on to ${next.years}`)]
      : h('p', {}, `To continue into ${next.years} a campaign also needs ${missing.length > 1 ? `${missing.slice(0, -1).join(', ')} and ${missing.at(-1)}` : missing[0]}. The next chapter can always be played from the historical position instead.`));
}

export function endingSheet(s, c, on) {
  const o = s.over;
  return h('article', { class: 'ending' },
    h('p', { class: 'folio' }, h('span', {}, label(s.history.at(-1).t, s.history.at(-1).span)), h('span', {}, `${s.leader}, ${c.scenario.parties[s.party].name}`)),
    h('h1', { id: 'sheet-title' }, o.title), h('p', { class: 'end-text' }, o.text),
    !o.lost && h('p', { class: 'end-text' }, o.office === 'pm' ? 'You are still Minister President, which is more than most people manage here.' : 'Somebody else is Minister President. The desk was always borrowed.'),
    belt(s, 0),
    h('div', { class: 'verdict' },
      h('div', { class: 'score' }, h('strong', {}, String(o.score)), h('span', {}, 'out of 100'), h('span', {}, `History itself: about ${o.history}`)),
      h('div', {}, h('h2', {}, o.rank.title), h('p', {}, o.rank.text))),
    h('table', { class: 'change' }, h('tbody', {}, o.rows.map(([n, v, m]) => h('tr', {}, h('th', { scope: 'row' }, n), h('td', {}, `${v} / ${m}`))))),
    onward(s, c, on),
    s.election && electionChart(s, c),
    h('h3', {}, 'Your front pages'), h('ol', { class: 'fronts' }, s.history.map((x) => h('li', {}, h('span', {}, label(x.t, x.span)), ` ${x.head}`))),
    h('div', { class: 'sheet-actions' }, on.saves('Save'), h('button', { type: 'button', class: 'primary', onclick: on.newGame }, 'Play again')));
}

export function helpSheet(on) {
  return h('article', { class: 'doc' }, h('h1', { id: 'sheet-title' }, 'How to play'),
    h('p', {}, 'You lead a political party in Latvia from November 1918 to August 1920. Keep the country alive, and if possible keep your job. They are separate problems.'),
    h('h2', {}, 'A turn'), h('ol', {}, h('li', {}, h('strong', {}, 'Dispatches. '), 'Something has happened. Decide.'), h('li', {}, h('strong', {}, 'Decisions. '), 'You have three a month (two in opposition or at sea), and everything draws on the same three: the army, other countries, home affairs and politics. Use the tabs, or select a country or a region on the map.'), h('li', {}, h('strong', {}, 'End the turn. '), 'Battles are fought, bills are paid and the newspaper tells you what happened.')),
    h('p', {}, 'A turn lasts a month while the country is in crisis. Once the fighting stops, turns last a quarter.'),
    h('h2', {}, 'Abroad'), h('p', {}, 'You cannot win this war alone. Britain has ships, rifles and access to American flour, Estonia has armoured trains, and Poland has an army next to Latgale. Everybody wants something. Britain is the two ships off the coast.'),
    h('h2', {}, 'The map'), h('ul', {}, h('li', {}, 'Pale land is yours. Everything else in Latvia is held by somebody: the Red Army, German troops, Bermondt’s army or the Estonians.'), h('li', {}, 'Arrows show attacks expected this turn. “Hold 62%” is your real chance of keeping that region. It changes as you dig in, recruit, or call the fleet.'), h('li', {}, 'When you are attacked in two places, make one the main front. It is free.')),
    h('h2', {}, 'In and out of office'), h('p', {}, 'If the People’s Council loses confidence in you, a rival cabinet takes over and governs by itself. You can then back it, denounce it, lobby it, or move a vote of no confidence when it is weak. Losing office is not losing the game.'),
    h('h2', {}, 'History'), h('p', {}, 'After each decision you are told what really happened. Options taken in reality are marked “As in history”, but only after you have chosen. Some minor episodes are invented, and say so.'),
    h('h2', {}, 'Saving'), h('p', {}, 'The browser keeps your campaign after every decision. “Save” writes all of it to a file, which any other browser or computer can load.', on.openDrive() && ' It can also save to your Google Drive, where you find it again on any computer. It asks which you want the first time.'),
    h('h2', {}, 'The belt'), h('p', {}, 'Each turn weaves one sign into the belt at the bottom of the screen.'), h('ul', {}, Object.values(MEANING).map((m) => h('li', {}, m))),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closeModal }, 'Back')));
}

export function sourcesSheet(on) {
  const link = (href, t) => h('a', { href, target: '_blank', rel: 'noopener' }, t);
  return h('article', { class: 'doc' }, h('h1', { id: 'sheet-title' }, 'History and sources'),
    h('p', {}, 'Dates and events in “What the record shows” were checked against the sources below. Numbers inside the game, such as army sizes, relations and odds, are simplified for play. Conversations, newspaper articles and ministers’ remarks are invented.'),
    h('p', {}, 'Your party leader is a fictional character standing in for the real politicians of the time. The Democratic Centre combines several small liberal parties into one.'),
    h('ul', { class: 'sources' },
      h('li', {}, link('https://en.wikipedia.org/wiki/Latvian_War_of_Independence', 'Latvian War of Independence'), ' – chronology'),
      h('li', {}, link('https://encyclopedia.1914-1918-online.net/article/cesis-battle-of/', '1914–1918 Online: Battle of Cēsis')),
      h('li', {}, link('https://www.mil.lv/sites/mil/files/document/Buklets0611.pdf', 'National Armed Forces of Latvia: War of Independence booklet')),
      h('li', {}, link('https://www.lsm.lv/raksts/dzive--stils/vesture/ka-maize-no-asv-kluva-par-izskirosu-ieroci-latvijas-neatkaribas-kara.a315448/', 'LSM: American flour in Liepāja, 1919')),
      h('li', {}, link('https://www.lsm.lv/latgales-atbrivosana', 'LSM: The liberation of Latgale')),
      h('li', {}, link('https://lvportals.lv/skaidrojumi/340065-ka-veleja-satversmes-sapulci-2022', 'LV portāls: How the Constitutional Assembly was elected')),
      h('li', {}, link('https://en.wikipedia.org/wiki/1920_Latvian_Constitutional_Assembly_election', '1920 election results')),
      h('li', {}, link('https://documentsdedroitinternational.fr/?p=69921', 'Text of the peace treaty of 11 August 1920')),
      h('li', {}, link('https://history.state.gov/historicaldocuments/frus1919Russia/d817', 'US State Department papers: Baltic peace talks, September 1919'))),
    h('h2', {}, 'The map'), h('p', {}, 'Coastlines come from Natural Earth (public domain). Latvia is slightly enlarged. Outer borders are approximate, because in these years they moved every few months; Vilnius, Memel and the lands to the east were all disputed.'),
    h('h2', {}, 'Type'), h('p', {}, 'League Gothic, Old Standard and Libre Franklin, under the SIL Open Font License.'),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closeModal }, 'Back')));
}

export function menuSheet(s, on) {
  return h('article', { class: 'doc menu' }, h('h1', { id: 'sheet-title' }, 'Menu'),
    h('p', {}, !storageWorks ? 'This browser is not keeping campaigns. Save yours to a file before you leave.' : s ? 'Your campaign is kept in this browser after every decision. To play on with another browser or computer, save it and open it there.' : 'A campaign file can be opened on any computer. A finished campaign can go on to the next chapter from its last page.'),
    h('div', { class: 'menu-list' },
      h('button', { type: 'button', onclick: on.closeModal }, s ? 'Continue' : 'Back'), h('button', { type: 'button', onclick: () => on.modal('help') }, 'How to play'), h('button', { type: 'button', onclick: () => on.modal('sources') }, 'History and sources'),
      s && on.saves('Save this campaign'),
      s && h('button', { type: 'button', onclick: on.leave }, 'Back to the first screen (your campaign is kept)'),
      on.openDrive() && h('button', { type: 'button', onclick: on.openDrive() }, 'Open a campaign from Google Drive'),
      h('label', { class: 'file' }, 'Load a campaign from a file', h('small', {}, 'It takes the place of the campaign of the same chapter in this browser.'), h('input', { type: 'file', accept: 'application/json,.json', onchange: on.importSave })),
      s && h('button', { type: 'button', class: 'danger', onclick: () => on.modal('restart') }, 'Start a new campaign')));
}
export function restartSheet(on) {
  return h('article', { class: 'doc menu' }, h('h1', { id: 'sheet-title' }, 'Start again?'), h('p', {}, 'This replaces the campaign of this chapter that is saved in this browser. The other chapters are not touched.'),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', onclick: on.closeModal }, 'Keep playing'), h('button', { type: 'button', class: 'primary', onclick: on.newGame }, 'Start a new campaign')));
}
