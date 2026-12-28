// Everything that opens on top of the map: dispatches, the newspaper, the ending, help and menu.
import { h } from './dom.js';
import { label, parseMonth } from '../engine/calendar.js';
import { count, fill, listing, tr } from '../engine/language.js';
import { oddsWord, percent, men, STAT_NAMES } from './format.js';
import { course, deltaChips, electionChart } from './panels.js';
import { continuation } from '../engine/chapters.js';
import { belt, MEANING } from './belt.js';
import { reached, storageWorks } from './save.js';
import { signKey } from './signs.js';
import { picture, playback } from './keepsake.js';
import { price } from './prices.js';

const monthName = (key) => label(parseMonth(key));
const fillText = (t, s) => fill(t, { mySeats: s.flags.mySeats ?? 0 });

/** G is the chapter's turn engine. odds: how to show the chances of an option, if not as one figure. */
/** more: (dispatch) => something a chapter has to say above the answers. */
export function eventSheet(s, c, on, G, { odds = null, more = null } = {}) {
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
    more?.(e) || null,
    mine
      ? h('div', { class: 'options' }, opts.map((x) => h('button', { type: 'button', disabled: !x.enabled, 'data-option': x.option.id, onclick: () => on.decide(x.option.id) }, h('strong', {}, x.option.label), h('span', { class: 'hint' }, x.enabled ? x.option.hint : x.why ?? tr('sheets.notPossibleAsThings')), x.enabled && price(s, c, x.option), x.enabled && (odds ? odds(x) : oddsLine(x)))))
      : h('div', { class: 'options opposition' },
        h('p', { class: 'leaning' }, tr('sheets.thisIsTheCabinets'), h('strong', {}, leaning.label), '.'), price(s, c, leaning),
        h('button', { type: 'button', 'data-stance': 'back', onclick: () => on.respond('back') }, h('strong', {}, tr('sheets.standWithTheCabinet')), h('span', { class: 'hint' }, tr('sheets.steadiesTheGovernmentYou'))),
        h('button', { type: 'button', 'data-stance': 'denounce', onclick: () => on.respond('denounce') }, h('strong', {}, tr('sheets.denounceIt')), h('span', { class: 'hint' }, tr('sheets.weakensTheGovernmentPays'))),
        opts.filter((x) => x.option.id !== lean && x.enabled).map((x) => h('button', { type: 'button', 'data-stance': 'lobby', onclick: () => on.respond('lobby', x.option.id) }, h('strong', {}, tr('sheets.lobbyFor', { label: x.option.label })), h('span', { class: 'hint' }, x.option.hint), price(s, c, x.option), h('span', { class: 'odds' }, tr('sheets.theyListen', { odds: oddsWord(G.lobbyChance(s, c)), p: percent(G.lobbyChance(s, c)) }))))));
}

export function outcomeSheet(s, c, out, on, { chips = deltaChips(out.deltas, c), extra = null } = {}) {
  const e = out.event;
  let lead = null;
  if (out.stance === 'back') lead = tr('sheets.youStoodWithThe');
  if (out.stance === 'denounce') lead = tr('sheets.youDenouncedTheDecision');
  if (out.stance === 'lobby') lead = out.swayed ? tr('sheets.theCabinetTookYour') : tr('sheets.theCabinetHeardYou');
  return h('article', { class: 'telegram outcome' },
    h('header', {}, h('span', {}, e.place), out.option.historical && h('span', { class: 'stamp' }, tr('sheets.asInHistory'))),
    h('h2', { id: 'sheet-title' }, out.option.label),
    lead && h('p', { class: 'leaning' }, lead),
    out.risky && h('p', { class: out.won ? 'won' : 'lost' }, out.won ? tr('sheets.itWorked') : tr('sheets.itDidNotWork')),
    h('p', {}, out.text),
    chips,
    extra ?? (e.id === 'election' && s.election && electionChart(s, c)),
    e.archive ? h('aside', { class: 'record' }, h('h3', {}, tr('sheets.whatTheRecordShows')), h('p', {}, e.archive)) : h('p', { class: 'invented' }, tr('sheets.thisEpisodeIsInvented')),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closeOutcome }, { event: tr('sheets.nextDispatch'), talks: tr('sheets.toTheCoalitionTalks'), budget: tr('sheets.toTheBudget') }[s.phase] ?? tr('sheets.toTheMap'))));
}

const WAR_ROWS = [['men', (x) => men(x)], ['arms', (x) => men(x)], ['treasury', (x) => tr('war.millions', { n: x.toFixed(0) })], ['food', (x) => x.toFixed(0)], ['people', (x) => x.toFixed(0)], ['conf', (x) => x.toFixed(0)]];
/** An engraving, if there is one. It has the name of its dispatch, and its description is in the wording. */
const engraving = (e) => e?.picture && h('img', { class: 'engraving', src: `assets/engravings/${e.id}.svg`, alt: e.picture, width: 640, height: 200, decoding: 'async' });
/** The dispatch with a picture that made this headline. */
const pictured = (c, head) => c.events.find((e) => e.picture && [e, ...(e.variants ?? [])].some((v) => v.options?.some((o) => o && [o.headline, o.win?.headline, o.lose?.headline].includes(head))));

export function paperSheet(s, c, on, { rows = WAR_ROWS, names = STAT_NAMES, long = false, plain = false, more = null } = {}) {
  const p = s.paper; const N = c.news;
  const isPm = s.office === 'pm';
  return h('article', { class: `paper ${p.bare ? 'bare' : ''}` },
    page(p, c, long, plain),
    h('div', { class: 'below' },
      record(p),
      h('table', { class: 'change' }, h('caption', {}, tr('sheets.theStateOfThe')), h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, h('span', { class: 'unseen' }, tr('sheets.figure'))), h('th', { scope: 'col' }, tr('sheets.before')), h('th', { scope: 'col' }, tr('sheets.now')))),
        h('tbody', {}, rows.map(([k, f]) => h('tr', {}, h('th', { scope: 'row' }, k === 'conf' && !isPm ? tr('sheets.cabinetsMajority') : names[k]), h('td', {}, f(p.before[k])), h('td', { class: f(p.after[k]) === f(p.before[k]) ? '' : p.after[k] > p.before[k] ? 'up' : 'down' }, f(p.after[k])))), more))),
    h('p', { class: 'fiction' }, N.note ?? tr('sheets.republikasRitsIsAn')),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closePaper }, s.over ? tr('sheets.seeHowItEnds') : tr('sheets.foldThePaper'))));
}
/** Title, leading article and columns: the same on the day and in the bound volume. */
function page(p, c, long, plain) {
  const N = c.news;
  return [
    h('header', { class: 'masthead' }, h('p', { class: 'folio' }, h('span', {}, tr('sheets.no', { no: p.no })), h('span', {}, `${p.place}, ${p.date}`), h('span', {}, tr('sheets.priceWhatYouHave'))), h('h1', { id: 'sheet-title' }, N.title), h('p', { class: 'tagline' }, p.tagline ?? N.tagline)),
    h('div', { class: 'lead' }, h('h2', {}, p.lead.head), engraving(pictured(c, p.lead.head)), h('p', {}, p.lead.body)),
    h('div', { class: 'columns' }, p.items.map((i) => h('section', { class: `k-${i.kind}` }, h('h3', {}, i.head), h('p', {}, i.body))),
      p.cabinet.length ? h('section', {}, h('h3', {}, tr('sheets.fromTheCabinetOffice')), h('p', {}, tr(long ? 'sheets.busyMonths' : 'sheets.busyMonth', { list: p.cabinet.map((x) => (plain ? x : x[0].toLowerCase() + x.slice(1))).join('; ') }))) : null,
      p.world.length ? h('section', { class: 'world' }, h('h3', {}, tr('sheets.fromAbroad')), p.world.map((w) => h('p', {}, w))) : null,
      p.voice && h('section', { class: 'voice' }, h('h3', {}, tr('sheets.othersWrite')), h('p', {}, p.voice.text), h('p', { class: 'by' }, p.voice.from)),
      p.serial && h('section', { class: 'novel' }, h('h3', {}, p.serial.head), h('p', { class: 'part' }, p.serial.part === 1 ? tr('sheets.ourNewNovel') : tr('sheets.ourNovelPart', { part: p.serial.part })), h('p', {}, p.serial.body), p.serial.more && h('p', { class: 'by' }, tr('sheets.toBeContinued'))),
      p.ad && h('section', { class: 'ad' }, h('h3', {}, h('span', { class: 'unseen' }, tr('sheets.advertisement')), p.ad.head), h('p', {}, p.ad.body)))];
}
const record = (p) => h('aside', { class: 'record' }, h('h3', {}, tr('sheets.whatTheRecordShows')), p.archive.map((a) => h('p', {}, h('strong', {}, `${monthName(a.month)}. `), a.text)), p.archive.length === 0 && h('p', {}, tr('sheets.noEntry')));

const closed = (text) => `${/[.?!…”]$/.test(text) ? text : `${text}.`} `;
/** The numbers that can be read again. Campaigns from before version 0.7 have them only from then on. */
export const numbers = (s) => (Array.isArray(s?.papers) ? s.papers : []);

/** An old number, and below it what the paper did not know. */
export function oldPaperSheet(s, c, on, no) {
  const all = numbers(s); const at = Math.max(0, all.findIndex((p) => p.no === no)); const p = all[at];
  const turn = (i, words, mark) => h('button', { type: 'button', 'data-action': mark, disabled: !all[i], onclick: () => on.oldPaper(all[i].no) }, words);
  const plain = c.chapter.id !== '1918';
  return h('article', { class: `paper old ${p.bare ? 'bare' : ''}` },
    h('nav', { class: 'volume', 'aria-label': tr('sheets.pastNumbers') }, turn(at - 1, tr('sheets.earlier'), 'earlier'),
      h('select', { 'aria-label': tr('sheets.chooseANumber'), onchange: (e) => on.oldPaper(Number(e.target.value)) }, all.map((x) => h('option', { value: x.no, selected: x === p }, `${x.date}: ${x.lead.head}`))),
      turn(at + 1, tr('sheets.later'), 'later')),
    page(p, c, p.date.includes('–'), plain),
    h('div', { class: 'below' }, record(p),
      h('aside', { class: 'unsaid' }, h('h3', {}, tr('sheets.whatThePaperDid')),
        p.unsaid?.length ? h('ul', {}, p.unsaid.map((x) => h('li', {}, h('strong', {}, closed(x.title)), h('em', {}, closed(x.label)), x.text, x.paper && h('span', { class: 'made-of-it' }, tr('sheets.whatItMadeOf', { paper: x.paper })))))
          : h('p', {}, tr('sheets.nothingThisTime')))),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closeModal }, tr('sheets.closeTheVolume'))));
}
/** The list of front pages on the last page. A headline opens its number, if there is one. */
export const frontPages = (s, on) => h('ol', { class: 'fronts' }, s.history.map((x, i) => h('li', {}, h('span', {}, label(x.t, x.span)), ' ', numbers(s).some((p) => p.no === i + 1) ? h('button', { type: 'button', class: 'front-link', 'data-open': `paper-${i + 1}`, onclick: () => on.oldPaper(i + 1) }, x.head) : x.head)));

/** Can this Latvia go on to the next chapter? */
function onward(s, c, on) {
  const next = c.chapters.find((x) => x.id === c.chapter.next);
  const { ok, missing } = continuation(s, c);
  return h('section', { class: `onward ${ok ? 'ok' : ''}` }, h('h2', {}, ok ? tr('sheets.thisLatviaGoesOn') : tr('sheets.thisLatviaEndsHere')),
    ok ? [h('p', {}, tr('sheets.theNextChapterIs', { title: next.title, years: next.years })), h('button', { type: 'button', class: 'primary', onclick: () => on.goOn(s) }, tr('sheets.goOnTo', { years: next.years }))]
      : h('p', {}, tr('sheets.toContinueIntoA', { years: next.years, list: listing(missing) })));
}

export function endingSheet(s, c, on) {
  const o = s.over;
  return h('article', { class: 'ending' },
    h('p', { class: 'folio' }, h('span', {}, label(s.history.at(-1).t, s.history.at(-1).span)), h('span', {}, `${s.leader}, ${c.scenario.parties[s.party].name}`)),
    h('h1', { id: 'sheet-title' }, o.title), h('p', { class: 'end-text' }, o.text),
    !o.lost && h('p', { class: 'end-text' }, o.office === 'pm' ? tr('sheets.youAreStillMinister') : tr('sheets.somebodyElseIsMinister')),
    belt(s, 0, undefined, on),
    h('div', { class: 'verdict' },
      h('div', { class: 'score' }, h('strong', {}, String(o.score)), h('span', {}, tr('sheets.outOf100')), h('span', {}, tr('sheets.historyItselfAbout', { history: o.history }))),
      h('div', {}, h('h2', {}, o.rank.title), h('p', {}, o.rank.text))),
    h('table', { class: 'change' }, h('tbody', {}, o.rows.map(([n, v, m]) => h('tr', {}, h('th', { scope: 'row' }, n), h('td', {}, `${v} / ${m}`))))),
    onward(s, c, on),
    playback(s, c), course(s, { print: true }), s.election && electionChart(s, c),
    h('h3', {}, tr('sheets.yourFrontPages')), frontPages(s, on),
    h('div', { class: 'sheet-actions' }, picture(s, c), on.saves(tr('sheets.save')), h('button', { type: 'button', class: 'primary', onclick: on.newGame }, tr('sheets.playAgain'))));
}

export function helpSheet(on) {
  return h('article', { class: 'doc' }, h('h1', { id: 'sheet-title' }, tr('sheets.howToPlay')),
    h('p', {}, tr('sheets.youLeadAPolitical')),
    h('h2', {}, tr('sheets.aTurn')), h('ol', {}, h('li', {}, h('strong', {}, tr('sheets.dispatches')), tr('sheets.somethingHasHappenedDecide')), h('li', {}, h('strong', {}, tr('sheets.decisions')), tr('sheets.youHaveThreeA')), h('li', {}, h('strong', {}, tr('sheets.endTheTurn')), tr('sheets.battlesAreFoughtBills'))),
    h('p', {}, tr('sheets.aTurnLastsA')),
    h('h2', {}, tr('sheets.abroad')), h('p', {}, tr('sheets.youCannotWinThis')),
    h('h2', {}, tr('sheets.theMap')), h('ul', {}, h('li', {}, tr('sheets.paleLandIsYours')), h('li', {}, tr('sheets.arrowsShowAttacksExpected')), h('li', {}, tr('sheets.whenYouAreAttacked'))),
    h('h2', {}, tr('sheets.theSigns')), h('p', {}, tr('sheets.theyStandForStrength')),
    signKey([['rifle', 'LV', tr('sheets.aboutThreeThousandMen')], ['rifle', 'LV', tr('sheets.menWithoutARifle'), true], ['trench', 'LV', tr('sheets.aLineOfTrenches')], ['train', 'EST', tr('sheets.anArmouredTrainBorrowed')], ['river', 'LAND', tr('sheets.theDaugava')], ['forest', 'LAND', tr('sheets.groundThatIsEasier')], ['ship', 'GB', tr('sheets.britishWarships')]]),
    h('h2', {}, tr('sheets.inAndOutOf')), h('p', {}, tr('sheets.ifThePeoplesCouncil')),
    h('h2', {}, tr('sheets.history')), h('p', {}, tr('sheets.afterEachDecisionYou')),
    h('h2', {}, tr('sheets.saving')), h('p', {}, tr('sheets.theBrowserKeepsYour'), on.openDrive() && tr('sheets.itCanAlsoSave')),
    h('h2', {}, tr('sheets.theBelt')), h('p', {}, tr('sheets.eachTurnWeavesOne')), h('ul', {}, Object.values(MEANING).map((m) => h('li', {}, m.join(': ')))),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closeModal }, tr('sheets.back'))));
}

export function sourcesSheet(on) {
  const link = (href, t) => h('a', { href, target: '_blank', rel: 'noopener' }, t);
  return h('article', { class: 'doc' }, h('h1', { id: 'sheet-title' }, tr('sheets.historyAndSources')),
    h('p', {}, tr('sheets.datesAndEventsIn')),
    h('p', {}, tr('sheets.yourPartyLeaderIs')),
    h('ul', { class: 'sources' },
      h('li', {}, link('https://en.wikipedia.org/wiki/Latvian_War_of_Independence', tr('sheets.latvianWarOfIndependence')), tr('sheets.chronology')),
      h('li', {}, link('https://encyclopedia.1914-1918-online.net/article/cesis-battle-of/', tr('sheets.n19141918OnlineBattle'))),
      h('li', {}, link('https://www.mil.lv/sites/mil/files/document/Buklets0611.pdf', tr('sheets.nationalArmedForcesOf'))),
      h('li', {}, link('https://www.lsm.lv/raksts/dzive--stils/vesture/ka-maize-no-asv-kluva-par-izskirosu-ieroci-latvijas-neatkaribas-kara.a315448/', tr('sheets.lsmAmericanFlourIn'))),
      h('li', {}, link('https://www.lsm.lv/latgales-atbrivosana', tr('sheets.lsmTheLiberationOf'))),
      h('li', {}, link('https://lvportals.lv/skaidrojumi/340065-ka-veleja-satversmes-sapulci-2022', tr('sheets.lvPortalsHowThe'))),
      h('li', {}, link('https://en.wikipedia.org/wiki/1920_Latvian_Constitutional_Assembly_election', tr('sheets.n1920ElectionResults'))),
      h('li', {}, link('https://documentsdedroitinternational.fr/?p=69921', tr('sheets.textOfThePeace'))),
      h('li', {}, link('https://history.state.gov/historicaldocuments/frus1919Russia/d817', tr('sheets.usStateDepartmentPapers'))),
      h('li', {}, link('https://www.lsm.lv/raksts/dzive--stils/vesture/28.02.2025-troickas-bataljons-un-imantas-pulks-pirms-105-gadiem-sarkanbaltsarkanie-strelnieki-devas-majup.a349970/', tr('sheets.lsmTheImantaRegiment'))),
      h('li', {}, link('https://en.wikipedia.org/wiki/Danish-Baltic_Auxiliary_Corps', tr('sheets.theDanishVolunteers')), ', ', link('https://www2.mfa.gov.lv/en/stockholm/bilateral-relations-of-latvia-and-sweden/history-of-diplomatic-relations-1776-2005', tr('sheets.relationsWithSweden')))),
    h('h2', {}, tr('sheets.theMap')), h('p', {}, tr('sheets.coastlinesComeFromNatural')),
    h('h2', {}, tr('sheets.type')), h('p', {}, tr('sheets.leagueGothicOldStandard')),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closeModal }, tr('sheets.back'))));
}

export function menuSheet(s, on) {
  return h('article', { class: 'doc menu' }, h('h1', { id: 'sheet-title' }, tr('sheets.menu')),
    h('p', {}, !storageWorks ? tr('sheets.thisBrowserIsNot') : s ? tr('sheets.yourCampaignIsKept') : tr('sheets.aCampaignFileCan')),
    h('div', { class: 'menu-list' },
      h('button', { type: 'button', onclick: on.closeModal }, s ? tr('sheets.continue') : tr('sheets.back')), h('button', { type: 'button', onclick: () => on.modal('help') }, tr('sheets.howToPlay')), h('button', { type: 'button', onclick: () => on.modal('sources') }, tr('sheets.historyAndSources')),
      numbers(s).length > 0 && h('button', { type: 'button', 'data-action': 'papers', onclick: () => on.oldPaper(numbers(s).at(-1).no) }, tr('sheets.pastNumbersOfThe')),
      s && on.saves(tr('sheets.saveThisCampaign')),
      s?.begun?.offered && !s.over && s.begun.offered !== s.rules && h('button', { type: 'button', onclick: () => on.modal('rules') }, tr('sheets.changeToTheNew')),
      s && h('button', { type: 'button', 'data-action': 'report', onclick: () => on.modal('report') }, tr('sheets.reportSomethingOdd')),
      s && h('button', { type: 'button', onclick: on.leave }, tr('sheets.backToTheFirst')),
      on.openDrive() && h('button', { type: 'button', onclick: on.openDrive() }, tr('sheets.openACampaignFrom')),
      h('label', { class: 'file' }, tr('sheets.loadACampaignFrom'), h('small', {}, tr('sheets.itTakesThePlace')), h('input', { type: 'file', accept: 'application/json,.json', onchange: on.importSave })),
      s && h('button', { type: 'button', class: 'danger', onclick: () => on.modal('restart') }, tr('sheets.startANewCampaign'))));
}
export function restartSheet(on) {
  return h('article', { class: 'doc menu' }, h('h1', { id: 'sheet-title' }, tr('sheets.startAgain')), h('p', {}, tr('sheets.thePresentCampaignIs')),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', onclick: on.closeModal }, tr('sheets.keepPlaying')), h('button', { type: 'button', class: 'primary', onclick: on.newGame }, tr('sheets.startANewCampaign'))));
}
/** A campaign from an older version of the game, whose rules have changed since. */
export function rulesSheet(s, on) {
  return h('article', { class: 'doc menu' }, h('h1', { id: 'sheet-title' }, tr('sheets.theGameHasNew')),
    h('p', {}, tr('sheets.thisCampaignWasBegun', { build: s.build })),
    h('p', {}, tr('sheets.youCanFinishIt')),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', 'data-action': 'new-rules', onclick: on.newRules }, tr('sheets.changeToTheNew2')), h('button', { type: 'button', class: 'primary', 'data-action': 'keep-rules', onclick: on.keepRules }, tr('sheets.keepTheOldOnes'))));
}
/** On the first screen, when a new campaign would take the place of one that is not finished. */
export function againSheet(own, on, keep) {
  return h('article', { class: 'doc menu' }, h('h1', { id: 'sheet-title' }, tr('sheets.beginANewCampaign')),
    h('p', {}, h('strong', {}, tr('sheets.hereNow')), tr('sheets.turn', { leader: own.leader, reached: reached(own), turn: own.turn })),
    h('p', {}, tr('sheets.itWillBeSet')),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', onclick: on.closeModal }, tr('sheets.keepIt')), keep(own), h('button', { type: 'button', class: 'primary', 'data-action': 'begin-new', onclick: on.beginAsked }, tr('sheets.beginANewOne'))));
}
