// Sheets of chapter 3: the first choice, chances in a dispatch, the vote of June 1940, the two endings, help and sources.
import { h, svg } from '../dom.js';
import { label } from '../../engine/calendar.js';
import { samePerson, wayOf } from '../../engine/thirties/start.js';
import { belt } from '../belt.js';
import { frontPages } from '../sheets.js';
import { signKey } from '../signs.js';
import { picture, playback } from '../keepsake.js';
import { swatch } from '../republic/chamber.js';
import { listing } from '../republic/words.js';
import { chanceText, chanceWord, list, speaker } from './words.js';
import { course } from './panels.js';
import { thousands, tr } from '../../engine/language.js';

/** The chances of an option: of the gamble itself, and of what matters afterwards. */
export const oddsLines = (c) => (x) => {
  const [lo, hi] = x.range ?? [x.odds, x.odds];
  return [x.odds !== null && h('span', { class: 'odds' }, `${chanceWord(lo, hi)}, ${chanceText(lo, hi)}`), x.shows && h('span', { class: 'odds shows' }, speaker(c)(`shows.${x.shows.id}`, { p: chanceText(x.shows.lo, x.shows.hi) }))];
};

/** How each bloc voted. A list without names is the Saeima that a leader called back. */
export function rollCall(s, c) {
  const t = speaker(c); const S = c.scenario;
  if (!s.flags.roll) return null;
  return h('table', { class: 'change roll' }, h('caption', {}, t('ending.vote')), h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, h('span', { class: 'unseen' }, tr('last.party'))), h('th', { scope: 'col' }, t('ending.no')), h('th', { scope: 'col' }, t('ending.yes')))),
    h('tbody', {}, s.flags.roll.filter(([id]) => id).map(([id, seats, no]) => h('tr', {}, h('th', { scope: 'row' }, swatch(id), S.blocs[id].short), h('td', {}, String(no)), h('td', {}, String(seats - no)))),
      h('tr', { class: 'mine' }, h('th', { scope: 'row' }, ''), h('td', {}, String(s.flags.roll.reduce((a, r) => a + r[2], 0))), h('td', {}, String(s.flags.roll.reduce((a, r) => a + r[1] - r[2], 0))))));
}

/** What a leader was told about the public mood, and what it was. */
function toldChart(s, c) {
  const t = speaker(c); const rows = s.history.filter((x) => x.told);
  if (s.way !== 'leader' || rows.length < 3) return null;
  const W = 720; const H = 190; const [l, r, top, bottom] = [34, 12, 12, 26];
  const x = (i) => l + (i / (rows.length - 1)) * (W - l - r); const y = (v) => top + (1 - v / 100) * (H - top - bottom);
  const line = (f) => rows.map((k, i) => `${x(i).toFixed(1)} ${y(f(k)).toFixed(1)}`);
  const years = rows.map((k, i) => [Math.floor(k.t / 12), i]).filter(([yr], i, all) => !i || all[i - 1][0] !== yr);
  return h('section', {}, h('h3', {}, t('ending.told')), h('p', { class: 'end-text' }, t('ending.toldText')),
    svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'told-chart', role: 'img', 'aria-label': `${t('ending.toldText')} ${rows.map((k) => `${label(k.t, k.span)}: ${k.told[0]}–${k.told[1]}, ${Math.round(k.stats.people)}`).join('; ')}` },
      [0, 25, 50, 75, 100].map((v) => [svg('line', { x1: l, x2: W - r, y1: y(v), y2: y(v), class: 'grid' }), svg('text', { x: l - 7, y: y(v) + 4, class: 'tick end' }, String(v))]),
      years.map(([yr, i]) => svg('text', { x: x(i), y: H - 7, class: 'tick' }, String(yr))),
      svg('polygon', { points: [...line((k) => k.told[1]), ...line((k) => k.told[0]).reverse()].join(' '), class: 'told-band' }),
      svg('polyline', { points: line((k) => k.stats.people).join(' '), class: 'told-line' })),
    h('p', { class: 'chart-key' }, h('span', { class: 'k-band' }, t('ending.band')), h('span', { class: 'k-line' }, t('ending.line'))));
}

export function endingSheet(s, c, on) {
  const o = s.over; const t = speaker(c); const S = c.scenario; const last = s.history.at(-1);
  const E = c.endings;
  const built = [...Object.entries(S.projects).filter(([id, p]) => (s.projects[id] ?? 0) >= p.steps).map(([, p]) => p.name), ...Object.entries(c.regions).filter(([id]) => s.regions[id].works >= 3).map(([, r]) => r.work.name)];
  return h('article', { class: `ending ${o.free ? '' : 'fallen'}` },
    h('p', { class: 'folio' }, h('span', {}, label(last.t, last.span)), h('span', {}, s.way === 'leader' ? s.leader : `${s.leader}, ${S.parties[s.party].name}`)),
    h('h1', { id: 'sheet-title' }, o.title), o.texts.map((x) => h('p', { class: 'end-text' }, x)), o.war && h('p', { class: 'end-text' }, o.war), o.out && h('p', { class: 'end-text' }, t('ending.out')),
    belt(s, 0, list(c, 'belt'), on),
    h('dl', { class: 'fates' }, h('div', {}, h('dt', {}, t('ending.latvia')), h('dd', {}, E.latvia[o.latvia].title)), h('div', {}, h('dt', {}, t('ending.you')), h('dd', {}, o.fate)), h('div', {}, h('dt', {}, t('ending.conduct')), h('dd', {}, o.how.title), h('dd', { class: 'why' }, o.how.text))),
    h('div', { class: 'verdict' }, h('div', { class: 'score' }, h('strong', {}, String(o.score)), h('span', {}, t('ending.of')), h('span', {}, t('ending.history', { n: o.history }))), h('div', {}, h('h2', {}, o.rank.title), h('p', {}, o.rank.text))),
    h('table', { class: 'change' }, h('tbody', {}, o.rows.map(([id, v, m]) => h('tr', {}, h('th', { scope: 'row' }, t(`score.${id}`)), h('td', {}, `${v} / ${m}`))))),
    o.free && h('p', { class: 'small-print' }, t('ending.free')),
    playback(s, c), rollCall(s, c), toldChart(s, c),
    h('section', {}, h('h3', {}, t('ending.saved')), h('p', { class: 'end-text' }, `${built.length ? `${listing(built)}.` : t('ending.built')} ${o.dead ? t('ending.dead', { n: thousands(Math.round(o.dead * 10) * 100) }) : ''}`)),
    course(s, c, { print: true }), h('h3', {}, t('ending.fronts')), frontPages(s, on),
    h('div', { class: 'sheet-actions' }, picture(s, c), on.saves(tr('last.save')), h('button', { type: 'button', class: 'primary', onclick: on.newGame }, t('ending.again'))));
}

/** **bold** in a sentence of the wording files. */
const rich = (text) => text.split('**').map((x, i) => (i % 2 ? h('strong', {}, x) : x));
export function helpSheet(c, on) {
  const t = speaker(c); const H = list(c, 'help');
  return h('article', { class: 'doc' }, h('h1', { id: 'sheet-title' }, H.title), h('p', {}, H.intro),
    H.parts.map(([title, ps, key], i) => [h('h2', {}, title), ps.map((p) => h('p', {}, rich(p), i === H.parts.length - 1 && on.openDrive() && H.drive)), key && signKey(key)]),
    h('h2', {}, H.beltTitle), h('ul', {}, Object.values(list(c, 'belt')).map((m) => h('li', {}, m.join(': ')))),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closeModal }, t('help.back'))));
}
export function sourcesSheet(c, on) {
  const Q = list(c, 'sources'); const link = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
  return h('article', { class: 'doc' }, h('h1', { id: 'sheet-title' }, Q.title), Q.parts.map((p) => h('p', {}, p)),
    h('ul', { class: 'sources' }, Q.links.map(([href, text]) => h('li', {}, link(href, text)))), h('p', {}, link(Q.moreLink, Q.more)),
    h('h2', {}, Q.mapTitle), h('p', {}, Q.map), h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closeModal }, Q.back)));
}

// ------------------------------------------------------------ the first screen

/** Somebody new must not have the name of the one before. */
const newcomer = (c, r) => list(c, 'start.newcomers').find((x) => x !== r.leader);

/** Which Latvia: the chair, the hundred, or one of your own from chapter 2. */
export function beginChoices(c, results) {
  const t = speaker(c); const old = c.chapters.find((x) => x.id === '1920');
  const own = results.filter((r) => wayOf(r)).slice(0, 4).map((r) => {
    const way = wayOf(r); const same = samePerson(r);
    const gone = Object.entries(r.regions).filter(([, x]) => x.owner !== 'LV').map(([k]) => c.regions[k].name);
    const text = same ? t(way === 'leader' ? 'start.ownLeader' : 'start.ownSaved') : t(way === 'leader' ? 'start.ownNew' : 'start.ownArrested', { leader: r.leader });
    return { id: r.campaign, own: true, title: t('start.own', { leader: r.leader }), text: `${text}${gone.length ? ` ${t('start.lost', { region: listing(gone) })}` : ''}`, note: r.score !== null ? t('start.ownScore', { score: r.score }) : old.years, asksParty: false, asksName: !same, name: same ? null : newcomer(c, r) };
  });
  return { legend: t('start.which'), hint: own.length ? null : t('start.hint'), cards: [
    { id: 'history', title: t('start.leaderTitle'), text: t('start.leaderText'), note: t('start.leaderNote'), asksParty: false, asksName: true, name: c.scenario.parties.lzs.defaultLeader },
    { id: 'saeima', title: t('start.saeimaTitle'), text: t('start.saeimaText'), note: t('start.saeimaNote'), asksParty: true, asksName: true }, ...own] };
}
/** What was chosen there, as the opening of a campaign: { from, way }. */
export function openingOf(c, results, { from, party, leader }) {
  const P = c.scenario.parties;
  if (from === 'saeima') return { way: 'saeima', from: { ...c.startSaeima, party, leader: leader || P[party].defaultLeader, office: P[party].office } };
  const r = results.find((x) => x.campaign === from);
  if (!r) return { way: 'leader', from: { ...c.start, leader: leader || P.lzs.defaultLeader } };
  const way = wayOf(r);
  if (samePerson(r)) return { way, from: r };
  // The chair is taken by somebody new, and nobody who was a Social Democrat is let near it.
  const next = way === 'leader' && r.party === 'lsdsp' ? 'lzs' : r.party;
  return { way, from: { ...r, party: next, office: way === 'leader' ? 'pm' : 'opposition', was: r.leader, leader: leader || newcomer(c, r) } };
}
