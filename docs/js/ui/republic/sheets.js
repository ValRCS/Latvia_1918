// Sheets of chapter 2: coalition talks, an offer of a ministry, the budget, the ending, help and sources.
import { h } from '../dom.js';
import * as P from '../../engine/republic/parliament.js';
import { LINES, ceiling, income, lineEffect } from '../../engine/republic/economy.js';
import { majority, seatsOf } from '../../engine/republic/lang.js';
import { label, yearOf } from '../../engine/calendar.js';
import { signed } from '../format.js';
import { belt, MEANING_1920 } from '../belt.js';
import { frontPages } from '../sheets.js';
import { hemicycle, swatch } from './chamber.js';
import { picture } from '../keepsake.js';
import { arrow, course } from './panels.js';
import { coins, listing, moodOf } from './words.js';
import { samePerson, wayOf } from '../../engine/thirties/start.js';

const cap = (t) => t[0].toUpperCase() + t.slice(1);

const WHY = {
  start: ['Build a cabinet', 'The old cabinet was built for a war. The President would like one that can survive a Tuesday. Invite partners until you have a majority. Each will want something in return.'],
  election: ['The President has sent for you', 'The people have spoken, in a great many directions. He would like you to find a majority in it.'],
  motion: ['Now you try', 'You brought it down. The President holds the door for you, with a certain look.'],
  fallen: ['Once more', 'You have fallen, and nobody else could stand up. The President asks whether you would mind.'],
  rival: ['The President has sent for you', 'The last cabinet has gone home. He is wondering whether you would care to be the next.'],
  resigned: ['The President has sent for you', 'You walked out, and the rest fell over. It was noticed at the Castle.'],
  reshuffle: ['Rebuild the coalition', 'Bring somebody in, let somebody go. Those who are already in keep the terms you gave them. Those you drop will remember it.'],
  last: ['The seventeenth of March', 'The Farmers’ Union has been asked to form a cabinet, and in the Farmers’ Union that means you.'],
};
const wish = { one: 'Will join for either of these', both: 'Will join only for both', in: 'In the cabinet now', no: 'Will not join you at present', never: 'Will never join you' };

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
    h('header', {}, h('span', {}, 'Rīga Castle'), h('span', {}, label(s.t, s.span))),
    h('h2', { id: 'sheet-title' }, title), h('p', {}, text),
    h('div', { class: 'talks-top' }, hemicycle(c, seats, { inside: [s.bloc, ...ids], centre: String(total), under: total >= need ? `${total - need + 1} more than half` : `${need - total} short of ${need}`, own: s.bloc }),
      h('div', { class: 'talks-sum' }, h('p', {}, h('strong', {}, `You bring ${s.blocs[s.bloc].seats} seats.`)),
        !ids.length && h('p', {}, s.talks.why === 'reshuffle' ? 'Everybody is at the door. Choose who may come back in.' : 'Choose what you are willing to promise. A promise about money is checked every January, a promise about a law every year, and a ministry costs a coin a year for as long as they hold it.'),
        lines.length > 0 && h('p', {}, `Promised every January: 3 coins ${lines.length > 1 ? 'each ' : ''}for ${listing(lines.map((k) => `“${S.lines[k].name}”`))}. You will have about ${income({ ...s, office: 'opposition', cabinet: null }, c).total} to share out.`),
        jobs > 0 && h('p', {}, `Ministries given away: ${jobs}. Each costs a coin a year.`),
        total < need && ids.length > 0 && h('p', { class: 'lost' }, `Without a majority you would be in danger from the first day.`))),
    h('ul', { class: 'offers' }, list.map((o) => {
      const b = S.blocs[o.id]; const on1 = o.id in picks;
      const blocked = o.will === 'no' || o.will === 'never';
      const foe = !blocked && !on1 && ids.find((x) => P.quarrel(c, x, o.id));
      return h('li', { class: `${on1 ? 'chosen' : ''} ${blocked ? 'blocked' : ''}` },
        h('div', { class: 'offer-head' }, swatch(o.id), h('div', {}, h('strong', {}, cap(b.short)), h('span', {}, `${o.seats} ${o.seats === 1 ? 'seat' : 'seats'}, ${o.id === 'red' ? 'against everything' : moodOf(s.blocs[o.id].mood)}`)),
          on1 && h('button', { type: 'button', class: 'drop', onclick: () => on.pick(o.id, null) }, o.will === 'in' ? 'Let them go' : 'Take back')),
        !on1 && h('p', { class: 'about' }, b.about),
        blocked ? h('p', { class: 'wish' }, `${wish[o.will]}.`)
          : foe ? h('p', { class: 'wish' }, `Will not sit with ${S.blocs[foe].name}.`)
            : o.will === 'in' ? (on1 ? h('p', { class: 'wish' }, o.kept.map((p) => p.label).join('. ') + '.') : h('button', { type: 'button', class: 'offer', 'data-offer': `${o.id}:in`, onclick: () => on.pick(o.id, []) }, 'Keep them, on the old terms'))
              : o.will === 'both' ? h('button', { type: 'button', class: `offer ${on1 ? 'on' : ''}`, 'data-offer': `${o.id}:both`, 'aria-pressed': String(on1), onclick: () => on.pick(o.id, on1 ? null : [0, 1]) }, h('b', {}, 'Both: '), o.prices.map((p, i) => (i ? p.label[0].toLowerCase() + p.label.slice(1) : p.label)).join(', and '))
                : h('div', { class: 'prices' }, o.prices.map((p, i) => h('button', { type: 'button', class: `offer ${picks[o.id]?.includes(i) ? 'on' : ''}`, 'data-offer': `${o.id}:${i}`, 'aria-pressed': String(!!picks[o.id]?.includes(i)), onclick: () => on.pick(o.id, picks[o.id]?.includes(i) ? null : [i]) }, p.label))));
    })),
    h('div', { class: 'talks-bar' }, h('p', { role: 'status' }, no ?? (total >= need ? 'The President is satisfied, and rather surprised.' : 'A minority cabinet. It has been known to work, for a while.')),
      h('div', { class: 'sheet-actions' }, h('button', { type: 'button', 'data-decline': true, onclick: on.declineLead }, { reshuffle: 'Leave it as it is', last: 'Let an older colleague do it' }[s.talks.why] ?? 'Let somebody else try'), h('button', { type: 'button', class: 'primary', 'data-form': true, disabled: !!no, onclick: on.form }, `Form the cabinet, ${total} seats`))));
}

export function joinSheet(s, c, on) {
  const S = c.scenario; const t = s.talks;
  const others = t.in.filter((id) => id !== s.bloc && id !== t.head);
  return h('article', { class: 'telegram' },
    h('header', {}, h('span', {}, 'Your flat, late'), h('span', {}, label(s.t, s.span))),
    h('h2', { id: 'sheet-title' }, 'They need your votes'),
    h('p', {}, `${cap(S.blocs[t.head].name)} are putting a cabinet together${others.length ? `, with ${listing(others.map((id) => S.blocs[id].name))}` : ''}. They are a few seats short. You are a few seats.`),
    h('p', {}, 'A minister has a desk, a line in the budget and a share of the blame. You could also stay outside, where the air is better and the view is worse.'),
    h('div', { class: 'options' },
      t.posts.map((m) => h('button', { type: 'button', 'data-post': m, onclick: () => on.acceptPost(m) }, h('strong', {}, `Accept, as ${S.ministries[m].title}`), h('span', { class: 'hint' }, `Dispatches about ${S.ministries[m].name.toLowerCase()} will come to your desk, and you will answer them.`))),
      h('button', { type: 'button', 'data-post': 'none', onclick: on.declinePost }, h('strong', {}, 'Stay in opposition'), h('span', { class: 'hint' }, 'Free to complain, and first in line when it falls.'))));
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
    h('header', {}, h('span', {}, 'The Ministry of Finance'), h('span', {}, `January ${yearOf(s.t)}`)),
    h('h2', { id: 'sheet-title' }, `${coins(inc.total)} for ${yearOf(s.t)}`),
    h('details', {}, h('summary', {}, 'Where they come from'), h('dl', { class: 'ledger' }, inc.rows.map(([t, x]) => [h('dt', {}, t), h('dd', {}, signed(x))]))),
    h('ul', { class: 'budget-lines' }, LINES.map((k) => {
      const d = effect(k, lines[k]);
      const wants = demands.filter((p) => p.line === k);
      return h('li', {}, h('div', { class: 'b-name' }, h('strong', {}, S.lines[k].name), h('span', {}, S.lines[k].hint), wants.map((p) => h('span', { class: lines[k] >= p.min ? 'met' : 'unmet' }, `${cap(S.blocs[p.id].name)} were promised ${p.min}`))),
        h('div', { class: 'stepper' }, h('button', { type: 'button', 'aria-label': `One coin less for ${S.lines[k].name}`, disabled: lines[k] <= 0, onclick: () => on.coin(k, -1) }, '−'),
          h('span', { class: 'coins', role: 'img', 'aria-label': coins(lines[k]) }, Array.from({ length: 6 }, (_, i) => h('i', { class: i < lines[k] ? '' : 'none' }))),
          h('button', { type: 'button', 'aria-label': `One coin more for ${S.lines[k].name}`, disabled: lines[k] >= 6 || spent >= most, onclick: () => on.coin(k, 1) }, '+')),
        h('div', { class: `b-now ${d > 0.6 ? 'up' : d < -0.6 ? 'down' : ''}` }, h('b', {}, now(k)), h('span', {}, arrow(d))));
    })),
    h('div', { class: `reserve ${left < 0 ? 'down' : ''}` }, h('strong', {}, left > 0 ? `${coins(left)} into the reserve` : left < 0 ? `${coins(-left)} out of the reserve` : 'Nothing into the reserve'), h('span', {}, `It will hold ${after}. The reserve pays for railways, dams and bad years.`)),
    s.t >= 1930 * 12 && s.t < 1933 * 12 && h('p', { class: 'small-print' }, 'In the crisis, trade, towns and farms sink every half-year whatever you do. Coins only slow it.'),
    own.note && h('p', { class: 'small-print' }, own.note),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', 'data-budget': true, onclick: on.budget }, own.verb ?? 'Put it to the vote')));
}

/** What comes after 15 May 1934, and who will be there. */
function onward(s, on) {
  const r = { regime: s.over.regime, place: s.over.id };
  const same = samePerson(r);
  return [h('p', {}, wayOf(r) === 'saeima' ? `With the Saeima still sitting, everything after this is unwritten. The world outside goes on as it did. ${same ? 'You are still there.' : 'You are not: your party will need somebody else.'}` : `The next chapter runs from the coup to New Year’s Eve 1940. ${same ? 'You are in the chair.' : 'Somebody else is in the chair. You can be that somebody.'}`),
    h('p', {}, 'Your result is kept in this browser, but browsers forget, so save the campaign to a file as well.'),
    h('button', { type: 'button', class: 'primary', onclick: () => on.goOn(s) }, 'Go on to 1934–1940')];
}

export function endingSheet(s, c, on) {
  const o = s.over; const last = s.history.at(-1);
  const S = c.scenario;
  const built = [...Object.entries(S.projects).filter(([id, p]) => (s.projects[id] ?? 0) >= p.steps).map(([, p]) => p.name), ...Object.entries(c.regions).filter(([id]) => s.regions[id].works >= 3).map(([, r]) => r.work.name)];
  const pmTurns = s.history.filter((x) => x.office === 'pm').reduce((a, x) => a + x.span, 0);
  return h('article', { class: 'ending' },
    h('p', { class: 'folio' }, h('span', {}, label(last.t, last.span)), h('span', {}, `${s.leader}, ${S.parties[s.party].name}`)),
    h('h1', { id: 'sheet-title' }, o.title), h('p', { class: 'end-text' }, o.text),
    belt(s, 0, MEANING_1920, on),
    h('div', { class: 'verdict' }, h('div', { class: 'score' }, h('strong', {}, String(o.score)), h('span', {}, 'out of 100'), h('span', {}, `History itself: about ${o.history}`)), h('div', {}, h('h2', {}, o.rank.title), h('p', {}, o.rank.text))),
    !o.lost && h('p', { class: 'small-print' }, 'The score was counted on 14 May, before your last decision. It says what the republic had to show by then, and nothing about the night that followed.'),
    h('table', { class: 'change' }, h('tbody', {}, o.rows.map(([n, v, m]) => h('tr', {}, h('th', { scope: 'row' }, n), h('td', {}, `${v} / ${m}`))))),
    h('section', {}, h('h3', {}, 'What you leave standing'), h('p', { class: 'end-text' }, `${built.length ? `${listing(built)}. ` : 'Nothing was finished, though a great deal was begun. '}You were head of government for ${Math.floor(pmTurns / 12)} years and ${pmTurns % 12} months of nearly fourteen years, and lost office ${s.flags.timesOut ?? 0} ${s.flags.timesOut === 1 ? 'time' : 'times'}.${s.flags.regained ? ` ${c.regions[s.flags.regained].name} came home, which never happened anywhere else.` : ''}`)),
    h('section', { class: `onward ${o.lost ? '' : 'ok'}` }, h('h2', {}, o.lost ? 'This Latvia ends here' : o.regime === 'parliament' ? 'Another history begins here' : 'This Latvia goes on'),
      o.lost ? h('p', {}, 'The republic did not reach the spring of 1934. You can begin again from 1920.') : onward(s, on)),
    course(s, { print: true }), h('h3', {}, 'Your front pages'), frontPages(s, on),
    h('div', { class: 'sheet-actions' }, picture(s, c), on.saves('Save'), h('button', { type: 'button', class: 'primary', onclick: on.newGame }, 'Play again')));
}

export function helpSheet(on) {
  return h('article', { class: 'doc' }, h('h1', { id: 'sheet-title' }, 'How to play'),
    h('p', {}, 'You lead a political party in Latvia from September 1920 to May 1934. Build a country that works, with a parliament that does not.'),
    h('h2', {}, 'A turn is half a year'), h('ol', {},
      h('li', {}, h('strong', {}, 'The budget, every January. '), 'If you are head of government, share out the coins. What you leave goes into the reserve.'),
      h('li', {}, h('strong', {}, 'Dispatches. '), 'Something has happened. Decide.'),
      h('li', {}, h('strong', {}, 'Decisions. '), 'Three if you govern, two if you do not. Projects, partners, regions and other countries all draw on the same ones.'),
      h('li', {}, h('strong', {}, 'End the turn. '), 'Partners may walk out, the Saeima may vote you down, and the newspaper tells you what happened.')),
    h('p', {}, 'What nobody was told is not in the newspaper. Sometimes it has noticed something all the same. On a keyboard 1 to 4 move to an answer, and Enter takes it.'),
    h('h2', {}, 'Cabinets'), h('p', {}, 'No party ever wins a majority. Invite other parties until more than half of the seats are behind you. Each has a price: coins on a line of the budget every year, yearly progress on a project, or a ministry, which costs a coin a year and cannot be broken. Partners who feel cheated leave.'),
    h('p', {}, 'The Saeima tab shows your chance of losing office in the coming half-year, and why. Losing office is not losing the game. You can be a minister in somebody else’s cabinet, or lead the opposition and bring it down.'),
    h('h2', {}, 'Money'), h('p', {}, 'Farms, schools, towns, trade and the army each need about two coins a year to stand still, more if the figure is high and fewer if it is low. The reserve pays for projects, for building in the regions and for bad years. There will be bad years.'),
    h('h2', {}, 'The map'), h('p', {}, 'What has been finished stays on it: a school, a mast, a dam. Point at a sign to read what it is. Neighbours change too. Watch the light.'),
    h('h2', {}, 'If a region is missing'), h('p', {}, 'The army cannot bring it back. Four occasions will come, years apart, and each has to succeed. It costs money, trade and friends, and it very rarely works. Nothing like it happened in reality.'),
    h('h2', {}, 'The spring of 1934'), h('p', {}, 'The score is counted on 14 May 1934. What you do on the night after that decides how the story goes on, not how many points you have.'),
    h('h2', {}, 'Saving'), h('p', {}, 'The browser keeps your campaign after every decision. “Save” writes all of it to a file, which any other browser or computer can load.', on.openDrive() && ' It can also save to your Google Drive, where you find it again on any computer. It asks which you want the first time.'),
    h('h2', {}, 'The belt'), h('p', {}, 'Select a sign to read the newspaper of that turn again, and below it what the paper did not know. The menu has all past numbers too.'), h('ul', {}, Object.values(MEANING_1920).slice(0, 4).map((m) => h('li', {}, m))),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closeModal }, 'Back')));
}

export function sourcesSheet(on) {
  const link = (href, t) => h('a', { href, target: '_blank', rel: 'noopener' }, t);
  return h('article', { class: 'doc' }, h('h1', { id: 'sheet-title' }, 'History and sources'),
    h('p', {}, 'Dates and events in “What the record shows” were checked against the sources below, and a few well-known facts are given from general knowledge. Coins, figures and odds are simplified for play. Conversations, newspaper articles and ministers’ remarks are invented, and so are the episodes that say so.'),
    h('p', {}, 'Real politicians appear only for what they really did. Kārlis Ulmanis is named because the last choice in this chapter is about what he did. If you lead the Farmers’ Union, you stand in his place, unless you let him have it.'),
    h('p', {}, 'Twenty or more parties sat in each Saeima. They are gathered here into eight groups. For the Saeima of 1931, nine small lists were placed by best guess.'),
    h('ul', { class: 'sources' },
      h('li', {}, 'Elections: ', [1922, 1925, 1928, 1931].map((y, i) => [i ? ', ' : '', link(`https://en.wikipedia.org/wiki/${y}_Latvian_parliamentary_election`, String(y))])),
      h('li', {}, link('https://en.wikipedia.org/wiki/Prime_Minister_of_Latvia', 'Heads of government')),
      h('li', {}, link('https://www.president.lv/en/janis-cakste', 'Chancery of the President: Jānis Čakste')),
      h('li', {}, link('https://bank.lv/images/stories/pielikumi/publikacijas/citaspublikacijas/Karnups_EN.pdf', 'Economic and Financial Developments in Latvia, 1920–1940')),
      h('li', {}, link('https://www.vestnesis.lv/ta/id/42221', 'Latvijas Vēstnesis: the Constitution and its second part')),
      h('li', {}, link('https://www.vestnesis.lv/ta/id/177298', 'Latvijas Vēstnesis: the last years of the Saeima')),
      h('li', {}, link('https://encyclopedia.1914-1918-online.net/article/riga-treaty-of/', '1914–1918 Online: the Peace of Rīga')),
      h('li', {}, link('https://en.wikipedia.org/wiki/Riga_Central_Market', 'Rīga Central Market'), ', ', link('https://www.ldz.lv/sites/default/files/liepaja-gluda.doc', 'the Liepāja–Glūda railway'), ', ', link('https://timenote.info/lv/jelgavas-cukurfabrika', 'the Jelgava sugar factory')),
      h('li', {}, link('https://www.lsm.lv/raksts/dzive-stils/vesture/01.11.2022-vai-zini-ka-sakas-latvijas-radio.a480510/', 'LSM: how Latvian radio began')),
      h('li', {}, link('https://www.vestnesis.lv/ta/id/31932', 'Latvijas Vēstnesis: the dam at Ķegums')),
      h('li', {}, link('https://en.wikipedia.org/wiki/1931_Latvian_Riga_Cathedral_referendum', 'The cathedral referendum of 1931')),
      h('li', {}, link('https://www.jta.org/archive/disastrous-floods-in-jewish-towns-of-latvia-inhabitants-of-friedrichstadt-taken-refuge-in-synagogue', 'The floods of 1928')),
      h('li', {}, 'The neighbours: ', link('https://cilj.co.uk/?p=4593', 'the award on the Lithuanian border'), ', ', link('https://en.wikipedia.org/wiki/Klaip%C4%97da_Revolt', 'Memel'), ', ', link('https://www2.mfa.gov.lv/en/stockholm/bilateral-relations-of-latvia-and-sweden/history-of-diplomatic-relations-1776-2005', 'Sweden'), ', ', link('https://en.wikipedia.org/wiki/Theodor_Nette', 'the night train from Moscow')),
      h('li', {}, 'People: ', link('https://memorialiemuzeji.lv/en/personalities/rainis/', 'Rainis'), ', ', link('https://en.wikipedia.org/wiki/Hermanis_Matisons', 'Hermanis Matisons'), ', ', link('https://www.olympedia.org/results/58015', 'Jānis Daliņš'), ', ', link('https://afsa.org/sites/default/files/flipping_book/0204/23/', 'the American legation'))),
    h('h2', {}, 'The map'), h('p', {}, 'Coastlines come from Natural Earth (public domain). Outer borders are approximate.'),
    h('div', { class: 'sheet-actions' }, h('button', { type: 'button', class: 'primary', onclick: on.closeModal }, 'Back')));
}
