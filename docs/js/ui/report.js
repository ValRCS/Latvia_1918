// “Report something odd”: where the player is, as text to copy. Never the leader’s name, and nothing is sent by the game.
import { h, $ } from './dom.js';
import { label } from '../engine/calendar.js';
import { BUILD, COMMITTED } from '../engine/version.js';
import * as Save from './save.js';
import { officeName, sentence } from './story.js';

const ISSUES = 'https://github.com/ValRCS/Latvia_1918/issues/new';

export function reportText(s, c) {
  const desk = s.phase === 'event' && s.queue.length ? `dispatch “${c.eventById[s.queue[0]]?.title ?? s.queue[0]}” (${s.queue[0]})` : { act: 'decisions', paper: 'the newspaper', over: 'the last page', talks: 'coalition talks', budget: 'the budget' }[s.phase] ?? s.phase;
  const last = (s.log ?? []).slice(-4).map((x) => `- ${sentence(x, c)}`.replaceAll(s.leader || '\u0000', '(name)'));
  return [
    `Latvia 1918–1940, version ${BUILD} of ${COMMITTED.slice(0, 10)}`,
    `Chapter ${c.chapter.years}, ${label(s.t, s.span)}, turn ${s.turn}. ${s.way === 'leader' ? 'Without a parliament' : `${c.scenario.parties[s.party].name}, ${officeName(s, c).toLowerCase()}`}`,
    `On the screen: ${desk}`,
    `Campaign ${Save.campaignId(s)}, ${Save.trail(s)}`,
    ...(last.length ? ['Last decisions:', ...last] : []),
    '', 'What was odd:', '',
  ].join('\n');
}

export function reportSheet(s, c, on) {
  const text = h('textarea', { id: 'report-text', rows: 13, 'aria-label': 'Report', spellcheck: 'false' });
  text.value = reportText(s, c);
  const say = (words) => { $('#report-said').textContent = words; };
  return h('article', { class: 'doc menu' }, h('h1', { id: 'sheet-title' }, 'Report something odd'),
    h('p', {}, 'Say what was odd below the last line. The rest says where you were, so that it can be found. Your name is not in it, and the game sends nothing by itself.'), text,
    h('p', { id: 'report-said', role: 'status', class: 'small-print' }, 'A saved campaign beside the report helps most.'),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', onclick: on.closeModal }, 'Back'),
      h('button', { type: 'button', 'data-action': 'report-github', onclick: () => window.open(`${ISSUES}?title=${encodeURIComponent(`${label(s.t, s.span)}: `)}&body=${encodeURIComponent(text.value)}`, '_blank', 'noopener') }, 'Open it on GitHub (public)'),
      h('button', { type: 'button', class: 'primary', 'data-action': 'report-copy', onclick: async () => { try { await navigator.clipboard.writeText(text.value); say('Copied. Paste it into a message.'); } catch { text.focus(); text.select(); say('The browser did not allow copying. The text is selected: press Ctrl+C.'); } } }, 'Copy')));
}
