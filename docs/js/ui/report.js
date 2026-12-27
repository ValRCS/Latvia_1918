// “Report something odd”: where the player is, as text to copy. Never the leader’s name, and nothing is sent by the game.
import { h, $ } from './dom.js';
import { label } from '../engine/calendar.js';
import { BUILD, COMMITTED } from '../engine/version.js';
import * as Save from './save.js';
import { officeName, sentence } from './story.js';
import { tr } from '../engine/language.js';

const ISSUES = 'https://github.com/ValRCS/Latvia_1918/issues/new';

export function reportText(s, c) {
  const desk = s.phase === 'event' && s.queue.length ? tr('report.dispatch', { x: c.eventById[s.queue[0]]?.title ?? s.queue[0], queue: s.queue[0] }) : { act: 'decisions', paper: tr('report.theNewspaper'), over: tr('report.theLastPage'), talks: tr('report.coalitionTalks'), budget: tr('report.theBudget') }[s.phase] ?? s.phase;
  const last = (s.log ?? []).slice(-4).map((x) => `- ${sentence(x, c)}`.replaceAll(s.leader || '\u0000', '(name)'));
  return [
    tr('report.latvia19181940Version', { BUILD, slice: COMMITTED.slice(0, 10) }),
    tr('report.chapterTurn', { years: c.chapter.years, when: label(s.t, s.span), turn: s.turn, x: s.way === 'leader' ? tr('report.withoutAParliament') : `${c.scenario.parties[s.party].name}, ${officeName(s, c).toLowerCase()}` }),
    tr('report.onTheScreen', { desk }),
    tr('report.campaign', { campaignId: Save.campaignId(s), trail: Save.trail(s) }),
    ...(last.length ? [tr('report.lastDecisions'), ...last] : []),
    '', tr('report.whatWasOdd'), '',
  ].join('\n');
}

export function reportSheet(s, c, on) {
  const text = h('textarea', { id: 'report-text', rows: 13, 'aria-label': tr('report.report'), spellcheck: 'false' });
  text.value = reportText(s, c);
  const say = (words) => { $('#report-said').textContent = words; };
  return h('article', { class: 'doc menu' }, h('h1', { id: 'sheet-title' }, tr('report.reportSomethingOdd')),
    h('p', {}, tr('report.sayWhatWasOdd')), text,
    h('p', { id: 'report-said', role: 'status', class: 'small-print' }, tr('report.aSavedCampaignBeside')),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', onclick: on.closeModal }, tr('report.back')),
      h('button', { type: 'button', 'data-action': 'report-github', onclick: () => window.open(`${ISSUES}?title=${encodeURIComponent(`${label(s.t, s.span)}: `)}&body=${encodeURIComponent(text.value)}`, '_blank', 'noopener') }, tr('report.openItOnGithub')),
      h('button', { type: 'button', class: 'primary', 'data-action': 'report-copy', onclick: async () => { try { await navigator.clipboard.writeText(text.value); say(tr('report.copiedPasteItInto')); } catch { text.focus(); text.select(); say(tr('report.theBrowserDidNot')); } } }, tr('report.copy'))));
}
