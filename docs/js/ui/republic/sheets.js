// Sheets of chapter 2: coalition talks, an offer of a ministry, the budget, the ending, help and sources.
import { finishedAt } from '../../engine/republic/works.js';
import { h } from '../dom.js';
import * as P from '../../engine/republic/parliament.js';
import { LINES, ceiling, income, lineEffect } from '../../engine/republic/economy.js';
import { majority, seatsOf } from '../../engine/republic/lang.js';
import { label, parseMonth, yearOf } from '../../engine/calendar.js';
import { count, table, tr } from '../../engine/language.js';
import { signed } from '../format.js';
import { belt, MEANING_1920 } from '../belt.js';
import { frontPages } from '../sheets.js';
import { hemicycle, swatch } from './chamber.js';
import { picture } from '../keepsake.js';
import { arrow, course } from './panels.js';
import { coins, listing, moodOf } from './words.js';
import { samePerson, wayOf } from '../../engine/thirties/start.js';

const cap = (t) => t[0].toUpperCase() + t.slice(1);

const WHY = table('peace.why');
const wish = table('peace.wish');

/** view.picks: { bloc: [chosen price numbers] } */
export function talksSheet(s, c, view, on) {
  const S = c.scenario;
  const picks = view.picks;
  const list = P.offers(s, c);
  const ids = Object.keys(picks);
  const seats = Object.fromEntries(Object.entries(s.blocs).map(([k, b]) => [k, b.seats]));
  const total = seatsOf(s, [s.bloc, ...ids]);
  const no = P.whyNot(s, c, picks);
  const need = majority(s);
  const chosen = ids.flatMap((id) => (picks[id] ?? []).map((i) => S.blocs[id].prices[i])).filter((p) => p.type === 'line');
  const lines = [...new Set(chosen.map((p) => p.line))];
  const jobs = ids.flatMap((id) => (picks[id] ?? []).map((i) => S.blocs[id].prices[i])).filter((p) => p.type === 'ministry').length;
  const [title, text] = view.whys?.[s.talks.why] ?? WHY[s.talks.why] ?? WHY.rival;
  return h('article', { class: 'telegram talks' },
    h('header', {}, h('span', {}, tr('peace.rigaCastle')), h('span', {}, label(s.t, s.span))),
    h('h2', { id: 'sheet-title' }, title), h('p', {}, text),
    h('div', { class: 'talks-top' }, hemicycle(c, seats, { inside: [s.bloc, ...ids], centre: String(total), under: total >= need ? tr('peace.moreThanHalf', { x: total - need + 1 }) : tr('peace.shortOf2', { x: need - total, need }), own: s.bloc }),
      h('div', { class: 'talks-sum' }, h('p', {}, h('strong', {}, tr('peace.youBringSeats', { seats: s.blocs[s.bloc].seats }))),
        !ids.length && h('p', {}, s.talks.why === 'reshuffle' ? tr('peace.everybodyIsAtThe') : tr('peace.chooseWhatYouAre')),
        lines.length > 0 && h('p', {}, tr(lines.length > 1 ? 'peace.promisedLines' : 'peace.promisedLine', { list: listing(lines.map((k) => tr('quoted', { x: S.lines[k].name }))), n: income({ ...s, office: 'opposition', cabinet: null }, c).total })),
        jobs > 0 && h('p', {}, tr('peace.ministriesGivenAwayEach', { jobs })),
        total < need && ids.length > 0 && h('p', { class: 'lost' }, tr('peace.withoutAMajorityYou')))),
    h('ul', { class: 'offers' }, list.map((o) => {
      const b = S.blocs[o.id]; const on1 = o.id in picks;
      const blocked = o.will === 'no' || o.will === 'never';
      const foe = !blocked && !on1 && ids.find((x) => P.quarrel(c, x, o.id));
      return h('li', { class: `${on1 ? 'chosen' : ''} ${blocked ? 'blocked' : ''}` },
        h('div', { class: 'offer-head' }, swatch(o.id), h('div', {}, h('strong', {}, cap(b.short)), h('span', {}, `${count('seats', o.seats)}, ${o.id === 'red' ? tr('peace.against') : moodOf(s.blocs[o.id].mood)}`)),
          on1 && h('button', { type: 'button', class: 'drop', onclick: () => on.pick(o.id, null) }, o.will === 'in' ? tr('peace.letThemGo') : tr('peace.takeBack'))),
        !on1 && h('p', { class: 'about' }, b.about),
        blocked ? h('p', { class: 'wish' }, `${wish[o.will]}.`)
          : foe ? h('p', { class: 'wish' }, tr('peace.willNotSitWith', { bloc: S.blocs[foe].name }))
            : o.will === 'in' ? (on1 ? h('p', { class: 'wish' }, o.kept.map((p) => p.label).join('. ') + '.') : h('button', { type: 'button', class: 'offer', 'data-offer': `${o.id}:in`, onclick: () => on.pick(o.id, []) }, tr('peace.keepThemOnThe')))
              : o.will === 'both' ? h('button', { type: 'button', class: `offer ${on1 ? 'on' : ''}`, 'data-offer': `${o.id}:both`, 'aria-pressed': String(on1), onclick: () => on.pick(o.id, on1 ? null : [0, 1]) }, h('b', {}, tr('peace.both')), o.prices.map((p, i) => (i ? p.label[0].toLowerCase() + p.label.slice(1) : p.label)).join(tr('peace.andPrice')))
                : h('div', { class: 'prices' }, o.prices.map((p, i) => h('button', { type: 'button', class: `offer ${picks[o.id]?.includes(i) ? 'on' : ''}`, 'data-offer': `${o.id}:${i}`, 'aria-pressed': String(!!picks[o.id]?.includes(i)), onclick: () => on.pick(o.id, picks[o.id]?.includes(i) ? null : [i]) }, p.label))));
    })),
    h('div', { class: 'talks-bar' }, h('p', { role: 'status' }, no ?? (total >= need ? tr('peace.thePresidentIsSatisfied') : tr('peace.aMinorityCabinetIt'))),
      h('div', { class: 'sheet-actions' }, h('button', { type: 'button', 'data-decline': true, onclick: on.declineLead }, { reshuffle: tr('peace.leaveItAsIt'), last: tr('peace.letAnOlderColleague') }[s.talks.why] ?? tr('peace.letSomebodyElseTry')), h('button', { type: 'button', class: 'primary', 'data-form': true, disabled: !!no, onclick: on.form }, tr('peace.formTheCabinetSeats', { total })))));
}

export function joinSheet(s, c, on) {
  const S = c.scenario; const t = s.talks;
  const others = t.in.filter((id) => id !== s.bloc && id !== t.head);
  return h('article', { class: 'telegram' },
    h('header', {}, h('span', {}, tr('peace.yourFlatLate')), h('span', {}, label(s.t, s.span))),
    h('h2', { id: 'sheet-title' }, tr('peace.theyNeedYourVotes')),
    h('p', {}, tr(others.length ? 'peace.joinWith' : 'peace.joinAlone', { head: S.blocs[t.head].name, others: listing(others.map((id) => S.blocs[id].name)) })),
    h('p', {}, tr('peace.aMinisterHasA')),
    h('div', { class: 'options' },
      t.posts.map((m) => h('button', { type: 'button', 'data-post': m, onclick: () => on.acceptPost(m) }, h('strong', {}, tr('peace.acceptAs', { title: S.ministries[m].title })), h('span', { class: 'hint' }, tr('peace.dispatchesAboutWillCome', { toLowerCase: S.ministries[m].name.toLowerCase() })))),
      h('button', { type: 'button', 'data-post': 'none', onclick: on.declinePost }, h('strong', {}, tr('peace.stayInOpposition')), h('span', { class: 'hint' }, tr('peace.freeToComplainAnd')))));
}

/** view.lines: { farms: n, … }. view.budget, if a chapter has rules of its own: effect(line, coins), now(line), verb, small print. */
export function budgetSheet(s, c, view, on) {
  const S = c.scenario; const inc = income(s, c); const lines = view.lines;
  const spent = LINES.reduce((a, k) => a + lines[k], 0);
  const left = inc.total - spent;
  const most = ceiling(s, c);
  const after = Math.floor(s.stats.money) + left;
  const own = view.budget ?? {};
  const effect = own.effect ?? ((k, n) => lineEffect(s.stats[k], n));
  const now = own.now ?? ((k) => String(Math.round(s.stats[k])));
  const demands = Object.entries(s.cabinet.promises).flatMap(([id, list]) => list.filter((p) => p.type === 'line').map((p) => ({ id, ...p })));
  return h('article', { class: 'telegram budget' },
    h('header', {}, h('span', {}, tr('peace.theMinistryOfFinance')), h('span', {}, label(parseMonth(`${yearOf(s.t)}-01`)))),
    h('h2', { id: 'sheet-title' }, tr('peace.for', { coins: coins(inc.total), yearOf: yearOf(s.t) })),
    h('details', {}, h('summary', {}, tr('peace.whereTheyComeFrom')), h('dl', { class: 'ledger' }, inc.rows.map(([t, x]) => [h('dt', {}, t), h('dd', {}, signed(x))]))),
    h('ul', { class: 'budget-lines' }, LINES.map((k) => {
      const d = effect(k, lines[k]);
      const wants = demands.filter((p) => p.line === k);
      return h('li', {}, h('div', { class: 'b-name' }, h('strong', {}, S.lines[k].name), h('span', {}, S.lines[k].hint), wants.map((p) => h('span', { class: lines[k] >= p.min ? 'met' : 'unmet' }, tr('peace.werePromised', { n: cap(S.blocs[p.id].name), min: p.min })))),
        h('div', { class: 'stepper' }, h('button', { type: 'button', 'aria-label': tr('peace.oneCoinLessFor', { line: S.lines[k].name }), disabled: lines[k] <= 0, onclick: () => on.coin(k, -1) }, '−'),
          h('span', { class: 'coins', role: 'img', 'aria-label': coins(lines[k]) }, Array.from({ length: 6 }, (_, i) => h('i', { class: i < lines[k] ? '' : 'none' }))),
          h('button', { type: 'button', 'aria-label': tr('peace.oneCoinMoreFor', { line: S.lines[k].name }), disabled: lines[k] >= 6 || spent >= most, onclick: () => on.coin(k, 1) }, '+')),
        h('div', { class: `b-now ${d > 0.6 ? 'up' : d < -0.6 ? 'down' : ''}` }, h('b', {}, now(k)), h('span', {}, arrow(d))));
    })),
    h('div', { class: `reserve ${left < 0 ? 'down' : ''}` }, h('strong', {}, left > 0 ? tr('peace.intoTheReserve', { coins: coins(left) }) : left < 0 ? tr('peace.outOfTheReserve', { coins: coins(-left) }) : tr('peace.nothingIntoTheReserve')), h('span', {}, tr('peace.itWillHoldThe', { after }))),
    s.t >= 1930 * 12 && s.t < 1933 * 12 && h('p', { class: 'small-print' }, tr('peace.inTheCrisisTrade')),
    own.note && h('p', { class: 'small-print' }, own.note),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', 'data-budget': true, onclick: on.budget }, own.verb ?? tr('peace.putItToThe'))));
}

/** What comes after 15 May 1934, and who will be there. */
function onward(s, on) {
  const r = { regime: s.over.regime, place: s.over.id };
  const same = samePerson(r);
  return [h('p', {}, wayOf(r) === 'saeima' ? tr('peace.withTheSaeimaStill', { x: same ? tr('peace.youAreStillThere') : tr('peace.youAreNotYour') }) : tr('peace.theNextChapterRuns', { x: same ? tr('peace.youAreInThe') : tr('peace.somebodyElseIsIn') })),
    h('p', {}, tr('peace.yourResultIsKept')),
    h('button', { type: 'button', class: 'primary', onclick: () => on.goOn(s) }, tr('peace.goOnTo1934'))];
}

export function endingSheet(s, c, on) {
  const o = s.over; const last = s.history.at(-1);
  const S = c.scenario;
  const built = [...Object.entries(S.projects).filter(([id, p]) => (s.projects[id] ?? 0) >= p.steps).map(([, p]) => p.name), ...Object.keys(c.regions).flatMap((id) => finishedAt(s, c, id).map((w) => w.name))];
  const pmTurns = s.history.filter((x) => x.office === 'pm').reduce((a, x) => a + x.span, 0);
  return h('article', { class: 'ending' },
    h('p', { class: 'folio' }, h('span', {}, label(last.t, last.span)), h('span', {}, `${s.leader}, ${S.parties[s.party].name}`)),
    h('h1', { id: 'sheet-title' }, o.title), h('p', { class: 'end-text' }, o.text),
    belt(s, 0, MEANING_1920, on),
    h('div', { class: 'verdict' }, h('div', { class: 'score' }, h('strong', {}, String(o.score)), h('span', {}, tr('peace.outOf100')), h('span', {}, tr('peace.historyItselfAbout', { history: o.history }))), h('div', {}, h('h2', {}, o.rank.title), h('p', {}, o.rank.text))),
    !o.lost && h('p', { class: 'small-print' }, tr('peace.theScoreWasCounted')),
    h('table', { class: 'change' }, h('tbody', {}, o.rows.map(([n, v, m]) => h('tr', {}, h('th', { scope: 'row' }, n), h('td', {}, `${v} / ${m}`))))),
    h('section', {}, h('h3', {}, tr('peace.whatYouLeaveStanding')), h('p', { class: 'end-text' }, [built.length ? `${listing(built)}.` : tr('peace.nothingBuilt'), tr('peace.career', { years: Math.floor(pmTurns / 12), months: pmTurns % 12, times: s.flags.timesOut ?? 0 }), s.flags.regained && tr('peace.cameHome', { region: c.regions[s.flags.regained].name })].filter(Boolean).join(' '))),
    h('section', { class: `onward ${o.lost ? '' : 'ok'}` }, h('h2', {}, o.lost ? tr('peace.thisLatviaEndsHere') : o.regime === 'parliament' ? tr('peace.anotherHistoryBeginsHere') : tr('peace.thisLatviaGoesOn')),
      o.lost ? h('p', {}, tr('peace.theRepublicDidNot')) : onward(s, on)),
    course(s, { print: true }), h('h3', {}, tr('peace.yourFrontPages')), frontPages(s, on),
    h('div', { class: 'sheet-actions' }, picture(s, c), on.saves(tr('peace.save')), h('button', { type: 'button', class: 'primary', onclick: on.newGame }, tr('peace.playAgain'))));
}

export function helpSheet(on) {
  return h('article', { class: 'doc' }, h('h1', { id: 'sheet-title' }, tr('peace.howToPlay')),
    h('p', {}, tr('peace.youLeadAPolitical')),
    h('h2', {}, tr('peace.aTurnIsHalf')), h('ol', {},
      h('li', {}, h('strong', {}, tr('peace.theBudgetEveryJanuary')), tr('peace.ifYouAreHead')),
      h('li', {}, h('strong', {}, tr('peace.dispatches')), tr('peace.somethingHasHappenedDecide')),
      h('li', {}, h('strong', {}, tr('peace.decisions')), tr('peace.threeIfYouGovern')),
      h('li', {}, h('strong', {}, tr('peace.endTheTurn')), tr('peace.partnersMayWalkOut'))),
    h('p', {}, tr('peace.whatNobodyWasTold')),
    h('h2', {}, tr('peace.cabinets')), h('p', {}, tr('peace.noPartyEverWins')),
    h('p', {}, tr('peace.theSaeimaTabShows')),
    h('h2', {}, tr('peace.money')), h('p', {}, tr('peace.farmsSchoolsTownsTrade')),
    h('h2', {}, tr('peace.theMap')), h('p', {}, tr('peace.whatHasBeenFinished')),
    h('h2', {}, tr('peace.ifARegionIs')), h('p', {}, tr('peace.theArmyCannotBring2')),
    h('h2', {}, tr('peace.theSpringOf1934')), h('p', {}, tr('peace.theScoreIsCounted')),
    h('h2', {}, tr('peace.saving')), h('p', {}, tr('peace.theBrowserKeepsYour'), on.openDrive() && tr('peace.itCanAlsoSave')),
    h('h2', {}, tr('peace.theBelt')), h('p', {}, tr('peace.selectASignTo')), h('ul', {}, Object.values(MEANING_1920).slice(0, 4).map((m) => h('li', {}, m.join(': ')))),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closeModal }, tr('peace.back'))));
}

export function sourcesSheet(on) {
  const link = (href, t) => h('a', { href, target: '_blank', rel: 'noopener' }, t);
  return h('article', { class: 'doc' }, h('h1', { id: 'sheet-title' }, tr('peace.historyAndSources')),
    h('p', {}, tr('peace.datesAndEventsIn')),
    h('p', {}, tr('peace.realPoliticiansAppearOnly')),
    h('p', {}, tr('peace.twentyOrMoreParties')),
    h('ul', { class: 'sources' },
      h('li', {}, tr('peace.elections'), [1922, 1925, 1928, 1931].map((y, i) => [i ? ', ' : '', link(`https://en.wikipedia.org/wiki/${y}_Latvian_parliamentary_election`, String(y))])),
      h('li', {}, link('https://en.wikipedia.org/wiki/Prime_Minister_of_Latvia', tr('peace.headsOfGovernment'))),
      h('li', {}, link('https://www.president.lv/en/janis-cakste', tr('peace.chanceryOfThePresident'))),
      h('li', {}, link('https://bank.lv/images/stories/pielikumi/publikacijas/citaspublikacijas/Karnups_EN.pdf', tr('peace.economicAndFinancialDevelopments'))),
      h('li', {}, link('https://www.vestnesis.lv/ta/id/42221', tr('peace.latvijasVestnesisTheConstitution'))),
      h('li', {}, link('https://www.vestnesis.lv/ta/id/177298', tr('peace.latvijasVestnesisTheLast'))),
      h('li', {}, link('https://encyclopedia.1914-1918-online.net/article/riga-treaty-of/', tr('peace.n19141918OnlineThe'))),
      h('li', {}, link('https://en.wikipedia.org/wiki/Riga_Central_Market', tr('peace.rigaCentralMarket')), ', ', link('https://www.ldz.lv/sites/default/files/liepaja-gluda.doc', tr('peace.theLiepajaGludaRailway')), ', ', link('https://timenote.info/lv/jelgavas-cukurfabrika', tr('peace.theJelgavaSugarFactory'))),
      h('li', {}, link('https://www.lsm.lv/raksts/dzive-stils/vesture/01.11.2022-vai-zini-ka-sakas-latvijas-radio.a480510/', tr('peace.lsmHowLatvianRadio'))),
      h('li', {}, link('https://www.vestnesis.lv/ta/id/31932', tr('peace.latvijasVestnesisTheDam'))),
      h('li', {}, link('https://en.wikipedia.org/wiki/1931_Latvian_Riga_Cathedral_referendum', tr('peace.theCathedralReferendumOf'))),
      h('li', {}, link('https://www.jta.org/archive/disastrous-floods-in-jewish-towns-of-latvia-inhabitants-of-friedrichstadt-taken-refuge-in-synagogue', tr('peace.theFloodsOf1928'))),
      h('li', {}, tr('later.sources'), link('https://www.infona.pl/resource/bwmeta1.element.cejsh-d63fef86-7dd3-455c-a175-d6eec7cedf13', tr('later.tervete')), ', ', link('https://www.visitmadona.lv/lv/box/files/Aiviekstes%20radio%20tornis.pdf', tr('later.kalsnava')), ', ', link('https://timenote.info/lv/events/Atklaj-Krustpils-cukurfabriku', tr('later.krustpils')), ', ', link('https://en.wikipedia.org/wiki/Liep%C4%81ja%E2%80%93Ventspils_Railway', tr('later.alsunga')), ', ', link('https://collection.sciencemuseumgroup.org.uk/people/cp132852', 'VEF'), ', ', link('https://lvportals.lv/norises/177170-latvija-19291938-2008', tr('later.tax')), ', ', link('https://www.vestnesis.lv/ta/id/82327', tr('later.treaties')), ', ', link('https://lvportals.lv/tiesas/175289', tr('later.readings'))),
      h('li', {}, tr('peace.theNeighbours'), link('https://cilj.co.uk/?p=4593', tr('peace.theAwardOnThe')), ', ', link('https://en.wikipedia.org/wiki/Klaip%C4%97da_Revolt', tr('peace.memel')), ', ', link('https://www2.mfa.gov.lv/en/stockholm/bilateral-relations-of-latvia-and-sweden/history-of-diplomatic-relations-1776-2005', tr('peace.sweden')), ', ', link('https://en.wikipedia.org/wiki/Theodor_Nette', tr('peace.theNightTrainFrom'))),
      h('li', {}, tr('peace.people'), link('https://memorialiemuzeji.lv/en/personalities/rainis/', tr('peace.rainis')), ', ', link('https://en.wikipedia.org/wiki/Hermanis_Matisons', tr('peace.hermanisMatisons')), ', ', link('https://www.olympedia.org/results/58015', tr('peace.janisDalins')), ', ', link('https://afsa.org/sites/default/files/flipping_book/0204/23/', tr('peace.theAmericanLegation')))),
    h('h2', {}, tr('peace.theMap')), h('p', {}, tr('peace.coastlinesComeFromNatural')),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closeModal }, tr('peace.back'))));
}
