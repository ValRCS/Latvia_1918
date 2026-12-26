// Everything that opens on top of the map: dispatches, the newspaper, the ending, help and menu.
import { h } from './dom.js';
import { label, MONTHS } from '../engine/calendar.js';
import { oddsWord, percent, men, STAT_NAMES } from './format.js';
import { course, deltaChips, electionChart } from './panels.js';
import { continuation } from '../engine/chapters.js';
import { belt, MEANING } from './belt.js';
import { reached, storageWorks } from './save.js';
import { signKey } from './signs.js';
import { picture, playback } from './keepsake.js';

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
    engraving(e), h('h2', { id: 'sheet-title' }, e.title),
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
/** An engraving, if there is one. It has the name of its dispatch, and its description is in the wording. */
const engraving = (e) => e?.picture && h('img', { class: 'engraving', src: `assets/engravings/${e.id}.svg`, alt: e.picture, width: 640, height: 200, decoding: 'async' });
/** The dispatch with a picture that made this headline. */
const pictured = (c, head) => c.events.find((e) => e.picture && [e, ...(e.variants ?? [])].some((v) => v.options?.some((o) => o && [o.headline, o.win?.headline, o.lose?.headline].includes(head))));

export function paperSheet(s, c, on, { rows = WAR_ROWS, names = STAT_NAMES, during = 'this month', plain = false, more = null } = {}) {
  const p = s.paper; const N = c.news;
  const isPm = s.office === 'pm';
  return h('article', { class: `paper ${p.bare ? 'bare' : ''}` },
    page(p, c, during, plain),
    h('div', { class: 'below' },
      record(p),
      h('table', { class: 'change' }, h('caption', {}, 'The state of the state'), h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, h('span', { class: 'unseen' }, 'Figure')), h('th', { scope: 'col' }, 'Before'), h('th', { scope: 'col' }, 'Now'))),
        h('tbody', {}, rows.map(([k, f]) => h('tr', {}, h('th', { scope: 'row' }, k === 'conf' && !isPm ? 'Cabinet’s majority' : names[k]), h('td', {}, f(p.before[k])), h('td', { class: f(p.after[k]) === f(p.before[k]) ? '' : p.after[k] > p.before[k] ? 'up' : 'down' }, f(p.after[k])))), more))),
    h('p', { class: 'fiction' }, N.note ?? 'Republikas Rīts is an invented newspaper reporting your campaign. “From abroad” and “What the record shows” are real history.'),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closePaper }, s.over ? 'See how it ends' : 'Fold the paper')));
}
/** Title, leading article and columns: the same on the day and in the bound volume. */
function page(p, c, during, plain) {
  const N = c.news;
  return [
    h('header', { class: 'masthead' }, h('p', { class: 'folio' }, h('span', {}, `No. ${p.no}`), h('span', {}, `${p.place}, ${p.date}`), h('span', {}, 'Price: what you have')), h('h1', { id: 'sheet-title' }, N.title), h('p', { class: 'tagline' }, p.tagline ?? N.tagline)),
    h('div', { class: 'lead' }, h('h2', {}, p.lead.head), engraving(pictured(c, p.lead.head)), h('p', {}, p.lead.body)),
    h('div', { class: 'columns' }, p.items.map((i) => h('section', { class: `k-${i.kind}` }, h('h3', {}, i.head), h('p', {}, i.body))),
      p.cabinet.length ? h('section', {}, h('h3', {}, 'FROM THE CABINET OFFICE'), h('p', {}, `Ministers were busy ${during} with the following: ${p.cabinet.map((x) => (plain ? x : x[0].toLowerCase() + x.slice(1))).join('; ')}.`)) : null,
      p.world.length ? h('section', { class: 'world' }, h('h3', {}, 'FROM ABROAD'), p.world.map((w) => h('p', {}, w))) : null,
      p.voice && h('section', { class: 'voice' }, h('h3', {}, 'OTHERS WRITE'), h('p', {}, p.voice.text), h('p', { class: 'by' }, p.voice.from)),
      p.serial && h('section', { class: 'novel' }, h('h3', {}, p.serial.head), h('p', { class: 'part' }, p.serial.part === 1 ? 'Our new novel' : `Our novel, part ${p.serial.part}`), h('p', {}, p.serial.body), p.serial.more && h('p', { class: 'by' }, 'To be continued')),
      p.ad && h('section', { class: 'ad' }, h('h3', {}, h('span', { class: 'unseen' }, 'Advertisement: '), p.ad.head), h('p', {}, p.ad.body)))];
}
const record = (p) => h('aside', { class: 'record' }, h('h3', {}, 'What the record shows'), p.archive.map((a) => h('p', {}, h('strong', {}, `${monthName(a.month)}. `), a.text)), p.archive.length === 0 && h('p', {}, 'No entry.'));

const closed = (text) => `${/[.?!…”]$/.test(text) ? text : `${text}.`} `;
/** The numbers that can be read again. Campaigns from before version 0.7 have them only from then on. */
export const numbers = (s) => (Array.isArray(s?.papers) ? s.papers : []);

/** An old number, and below it what the paper did not know. */
export function oldPaperSheet(s, c, on, no) {
  const all = numbers(s); const at = Math.max(0, all.findIndex((p) => p.no === no)); const p = all[at];
  const turn = (i, words, mark) => h('button', { type: 'button', 'data-action': mark, disabled: !all[i], onclick: () => on.oldPaper(all[i].no) }, words);
  const plain = c.chapter.id !== '1918';
  return h('article', { class: `paper old ${p.bare ? 'bare' : ''}` },
    h('nav', { class: 'volume', 'aria-label': 'Past numbers' }, turn(at - 1, 'Earlier', 'earlier'),
      h('select', { 'aria-label': 'Choose a number', onchange: (e) => on.oldPaper(Number(e.target.value)) }, all.map((x) => h('option', { value: x.no, selected: x === p }, `${x.date}: ${x.lead.head}`))),
      turn(at + 1, 'Later', 'later')),
    page(p, c, p.date.includes('–') ? 'in these months' : 'this month', plain),
    h('div', { class: 'below' }, record(p),
      h('aside', { class: 'unsaid' }, h('h3', {}, 'What the paper did not know'),
        p.unsaid?.length ? h('ul', {}, p.unsaid.map((x) => h('li', {}, h('strong', {}, closed(x.title)), h('em', {}, closed(x.label)), x.text, x.paper && h('span', { class: 'made-of-it' }, `What it made of that: “${x.paper}”`))))
          : h('p', {}, 'Nothing, this time.'))),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closeModal }, 'Close the volume')));
}
/** The list of front pages on the last page. A headline opens its number, if there is one. */
export const frontPages = (s, on) => h('ol', { class: 'fronts' }, s.history.map((x, i) => h('li', {}, h('span', {}, label(x.t, x.span)), ' ', numbers(s).some((p) => p.no === i + 1) ? h('button', { type: 'button', class: 'front-link', 'data-open': `paper-${i + 1}`, onclick: () => on.oldPaper(i + 1) }, x.head) : x.head)));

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
    belt(s, 0, undefined, on),
    h('div', { class: 'verdict' },
      h('div', { class: 'score' }, h('strong', {}, String(o.score)), h('span', {}, 'out of 100'), h('span', {}, `History itself: about ${o.history}`)),
      h('div', {}, h('h2', {}, o.rank.title), h('p', {}, o.rank.text))),
    h('table', { class: 'change' }, h('tbody', {}, o.rows.map(([n, v, m]) => h('tr', {}, h('th', { scope: 'row' }, n), h('td', {}, `${v} / ${m}`))))),
    onward(s, c, on),
    playback(s, c), course(s, { print: true }), s.election && electionChart(s, c),
    h('h3', {}, 'Your front pages'), frontPages(s, on),
    h('div', { class: 'sheet-actions' }, picture(s, c), on.saves('Save'), h('button', { type: 'button', class: 'primary', onclick: on.newGame }, 'Play again')));
}

export function helpSheet(on) {
  return h('article', { class: 'doc' }, h('h1', { id: 'sheet-title' }, 'How to play'),
    h('p', {}, 'You lead a political party in Latvia from November 1918 to August 1920. Keep the country alive, and if possible keep your job. They are separate problems.'),
    h('h2', {}, 'A turn'), h('ol', {}, h('li', {}, h('strong', {}, 'Dispatches. '), 'Something has happened. Decide.'), h('li', {}, h('strong', {}, 'Decisions. '), 'You have three a month (two in opposition or at sea), and everything draws on the same three: the army, other countries, home affairs and politics. Use the tabs, or select a country or a region on the map.'), h('li', {}, h('strong', {}, 'End the turn. '), 'Battles are fought, bills are paid and the newspaper tells you what happened.')),
    h('p', {}, 'A turn lasts a month while the country is in crisis. Once the fighting stops, turns last a quarter. On a keyboard 1 to 4 move to an answer, and Enter takes it.'),
    h('h2', {}, 'Abroad'), h('p', {}, 'You cannot win this war alone. Britain has ships, rifles and access to American flour, Estonia has armoured trains, and Poland has an army next to Latgale. Everybody wants something. Britain is the two ships off the coast.'),
    h('h2', {}, 'The map'), h('ul', {}, h('li', {}, 'Pale land is yours. Everything else in Latvia is held by somebody: the Red Army, German troops, Bermondt’s army or the Estonians.'), h('li', {}, 'Arrows show attacks expected this turn. Each has a plate: above the line whoever comes, below it whoever stands there. “Hold 62%” is your real chance of keeping that region. It changes as you dig in, recruit, or call the fleet.'), h('li', {}, 'When you are attacked in two places, make one the main front. It is free.')),
    h('h2', {}, 'The signs'), h('p', {}, 'They stand for strength, not for heads. Below an enemy flag they show how firmly somebody holds a region, and so where to strike.'),
    signKey([['rifle', 'LV', 'About three thousand men who can fight. Yours are pale, the Red Army is red, Bermondt yellow, the Germans grey, the Estonians blue'], ['rifle', 'LV', 'Men without a rifle. Do not count on them', true], ['trench', 'LV', 'A line of trenches'], ['train', 'EST', 'An armoured train, borrowed from Estonia'], ['river', 'LAND', 'The Daugava'], ['forest', 'LAND', 'Ground that is easier to defend than to attack'], ['ship', 'GB', 'British warships']]),
    h('h2', {}, 'In and out of office'), h('p', {}, 'If the People’s Council loses confidence in you, a rival cabinet takes over and governs by itself. You can then back it, denounce it, lobby it, or move a vote of no confidence when it is weak. Losing office is not losing the game.'),
    h('h2', {}, 'History'), h('p', {}, 'After each decision you are told what really happened. Options taken in reality are marked “As in history”, but only after you have chosen. Some minor episodes are invented, and say so.'),
    h('h2', {}, 'Saving'), h('p', {}, 'The browser keeps your campaign after every decision. “Save” writes all of it to a file, which any other browser or computer can load.', on.openDrive() && ' It can also save to your Google Drive, where you find it again on any computer. It asks which you want the first time.'),
    h('h2', {}, 'The belt'), h('p', {}, 'Each turn weaves one sign into the belt at the bottom of the screen. Select a sign to read the newspaper of that turn again, and below it what the paper did not know. The menu has all past numbers too.'), h('ul', {}, Object.values(MEANING).map((m) => h('li', {}, m))),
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
      h('li', {}, link('https://history.state.gov/historicaldocuments/frus1919Russia/d817', 'US State Department papers: Baltic peace talks, September 1919')),
      h('li', {}, link('https://www.lsm.lv/raksts/dzive--stils/vesture/28.02.2025-troickas-bataljons-un-imantas-pulks-pirms-105-gadiem-sarkanbaltsarkanie-strelnieki-devas-majup.a349970/', 'LSM: the Imanta regiment comes home from Vladivostok')),
      h('li', {}, link('https://en.wikipedia.org/wiki/Danish-Baltic_Auxiliary_Corps', 'The Danish volunteers'), ', ', link('https://www2.mfa.gov.lv/en/stockholm/bilateral-relations-of-latvia-and-sweden/history-of-diplomatic-relations-1776-2005', 'relations with Sweden'))),
    h('h2', {}, 'The map'), h('p', {}, 'Coastlines come from Natural Earth (public domain). Latvia is slightly enlarged. Outer borders are approximate, because in these years they moved every few months; Vilnius, Memel and the lands to the east were all disputed.'),
    h('h2', {}, 'Type'), h('p', {}, 'League Gothic, Old Standard and Libre Franklin, under the SIL Open Font License.'),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closeModal }, 'Back')));
}

export function menuSheet(s, on) {
  return h('article', { class: 'doc menu' }, h('h1', { id: 'sheet-title' }, 'Menu'),
    h('p', {}, !storageWorks ? 'This browser is not keeping campaigns. Save yours to a file before you leave.' : s ? 'Your campaign is kept in this browser after every decision. To play on with another browser or computer, save it and open it there.' : 'A campaign file can be opened on any computer. A finished campaign can go on to the next chapter from its last page.'),
    h('div', { class: 'menu-list' },
      h('button', { type: 'button', onclick: on.closeModal }, s ? 'Continue' : 'Back'), h('button', { type: 'button', onclick: () => on.modal('help') }, 'How to play'), h('button', { type: 'button', onclick: () => on.modal('sources') }, 'History and sources'),
      numbers(s).length > 0 && h('button', { type: 'button', 'data-action': 'papers', onclick: () => on.oldPaper(numbers(s).at(-1).no) }, 'Past numbers of the newspaper'),
      s && on.saves('Save this campaign'),
      s?.begun?.offered && !s.over && s.begun.offered !== s.rules && h('button', { type: 'button', onclick: () => on.modal('rules') }, 'Change to the new rules of the game'),
      s && h('button', { type: 'button', 'data-action': 'report', onclick: () => on.modal('report') }, 'Report something odd'),
      s && h('button', { type: 'button', onclick: on.leave }, 'Back to the first screen (your campaign is kept)'),
      on.openDrive() && h('button', { type: 'button', onclick: on.openDrive() }, 'Open a campaign from Google Drive'),
      h('label', { class: 'file' }, 'Load a campaign from a file', h('small', {}, 'It takes the place of the campaign of the same chapter in this browser.'), h('input', { type: 'file', accept: 'application/json,.json', onchange: on.importSave })),
      s && h('button', { type: 'button', class: 'danger', onclick: () => on.modal('restart') }, 'Start a new campaign')));
}
export function restartSheet(on) {
  return h('article', { class: 'doc menu' }, h('h1', { id: 'sheet-title' }, 'Start again?'), h('p', {}, 'The present campaign is set aside. The first screen can bring it back, until you replace another one. The other chapters are not touched.'),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', onclick: on.closeModal }, 'Keep playing'), h('button', { type: 'button', class: 'primary', onclick: on.newGame }, 'Start a new campaign')));
}
/** A campaign from an older version of the game, whose rules have changed since. */
export function rulesSheet(s, on) {
  return h('article', { class: 'doc menu' }, h('h1', { id: 'sheet-title' }, 'The game has new rules'),
    h('p', {}, `This campaign was begun in version ${s.build}. Dispatches, decisions or odds have changed since, and it still has the old ones.`),
    h('p', {}, 'You can finish it as you began it. Or it can take up the new rules from this turn on, and then new dispatches may come in it too. What has been decided stays, and the change is noted in the record of the campaign.'),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', 'data-action': 'new-rules', onclick: on.newRules }, 'Change to the new rules'), h('button', { type: 'button', class: 'primary', 'data-action': 'keep-rules', onclick: on.keepRules }, 'Keep the old ones')));
}
/** On the first screen, when a new campaign would take the place of one that is not finished. */
export function againSheet(own, on, keep) {
  return h('article', { class: 'doc menu' }, h('h1', { id: 'sheet-title' }, 'Begin a new campaign?'),
    h('p', {}, h('strong', {}, 'Here now: '), `${own.leader}, ${reached(own)}, turn ${own.turn}`),
    h('p', {}, 'It will be set aside. This screen can bring it back, until you replace another one.'),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', onclick: on.closeModal }, 'Keep it'), keep(own), h('button', { type: 'button', class: 'primary', 'data-action': 'begin-new', onclick: on.beginAsked }, 'Begin a new one')));
}
