// The record of a campaign in words, turn by turn, for the saved file.
import { label, parseMonth } from '../engine/calendar.js';
import { dress } from '../engine/wording.js';

const listing = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const OFFICE = { pm: 'Head of government', minister: 'Minister', opposition: 'In opposition' };
export const officeName = (s, c) => (s.way === 'leader' ? 'Head of the government, without a parliament' : null) ?? (s.office === 'minister' ? c.scenario.ministries[s.cabinet?.ministry]?.title : null) ?? OFFICE[s.office];

/** Fills the places in a dispatch that depended on the campaign. */
function fill(text, x, c) {
  const pair = c.news.pretexts?.[x.pretext]; const [pretext, gift] = pair?.words ?? pair ?? [];
  const map = { pretext, gift, bloc: c.scenario.blocs?.[x.bloc]?.name, region: c.regions[x.region]?.name, name: x.name && c.name?.(x.name), chair: c.scenario.chairs?.[x.chair]?.name, round: x.round && c.say?.(`engine.round${x.round}`), ...c.news.refusals?.[x.over] };
  return text.replace(/\{(\w+)\}/g, (m, k) => map[k] ?? m);
}
/** The wording that was on the table when it was decided. */
const asItWas = (item, x) => dress(item, (v) => !!x.worn?.includes(v.id));
const came = (x) => (x.won === undefined ? '' : x.won ? ' (it worked)' : ' (it did not work)');

function action(id, target, c, x = {}) {
  const S = c.scenario;
  const a = asItWas(c.actionById[id], x);
  if (id === 'project' && S.projects?.[target]) return `Project: ${S.projects[target].name}`;
  if (id === 'work' && c.regions[target]?.work) return `Built in ${c.regions[target].name}: ${c.regions[target].work.name}`;
  if (id === 'dinner' && S.pillars?.[target]) return `Received ${S.pillars[target].name}`;
  if (['dinner', 'dine'].includes(id) && S.blocs?.[target]) return `Dinner with ${S.blocs[target].name}`;
  if (id === 'appoint') { const [chair, kind] = target.split(':'); return `New ${S.chairs[chair].name}: ${{ argues: 'somebody who argues', agrees: 'somebody who agrees', friend: 'a friend' }[kind]}`; }
  const country = a?.group.startsWith('country:') ? c.countries[a.group.slice(8)]?.name : null;
  const where = c.regions[target]?.name ?? country;
  return `${where ? `${where}: ` : ''}${a?.label ?? id}`;
}

function dispatch(x, c) {
  const e = asItWas(c.eventById[x.event], x);
  const option = (id) => { const o = e?.options.find((k) => k.id === id); return fill(o?.label ?? id, x, c); };
  const title = fill(e?.title ?? x.event, x, c);
  if (x.do === 'decide') return `${title} → ${option(x.option)}${came(x)}`;
  const chose = `the cabinet chose “${option(x.option)}”${came(x)}`;
  if (x.stance === 'lobby') return `${title} → lobbied for “${option(x.wanted)}”, ${x.swayed ? 'and they listened' : `in vain; ${chose}`}`;
  return `${title} → ${x.stance === 'back' ? 'stood with the cabinet' : 'denounced the cabinet'}; ${chose}`;
}

/** One command in words. Campaigns begun before version 0.3.1 noted only their standing actions, as [month, id, …]. */
export function sentence(x, c) {
  const S = c.scenario;
  if (Array.isArray(x)) return action(x[1], x.at(-1), c);
  switch (x.do) {
    case 'act': return action(x.id, x.target, c, x) + came(x);
    case 'decide': case 'respond': return dispatch(x, c);
    case 'focus': return x.on ? `Main front: ${c.regions[x.target].name}` : 'No main front';
    case 'cancel': return 'Called off the offensive';
    case 'form': {
      const partners = Object.entries(x.picks).map(([id, chosen]) => `${S.blocs[id].name}${chosen.length ? ` (${chosen.map((i) => S.blocs[id].prices[i].label).join('; ')})` : ''}`);
      return partners.length ? `Formed a cabinet with ${listing(partners)}` : 'Formed a cabinet alone';
    }
    case 'decline': return x.why === 'reshuffle' ? 'Left the coalition as it was' : 'Let somebody else form the cabinet';
    case 'accept': return `Joined the cabinet as ${S.ministries[x.ministry].title}`;
    case 'refuse': return 'Declined a ministry, and stayed in opposition';
    case 'rules': return 'Went on under the rules of a newer version of the game';
    case 'engine': return 'Went on in a newer version of the game';
    case 'budget': return `Budget: ${Object.entries(x.lines).map(([k, n]) => `${S.lines[k].name} ${n}`).join(', ')}`;
    default: return x.do;
  }
}

/** The campaign so far: one entry for each turn, the present one last. */
export function story(s, c) {
  const log = s.log ?? [];
  const month = (x) => parseMonth(Array.isArray(x) ? x[0] : x.t);
  const turns = s.history.map((x) => ({ ...x }));
  if (!s.over && s.phase !== 'paper') turns.push({ t: s.t, span: s.span });
  const out = turns.map((x) => {
    const decisions = log.filter((k) => month(k) === x.t).map((k) => sentence(k, c));
    return { turn: label(x.t, x.span), ...(x.office ? { office: OFFICE[x.office], newspaper: x.head } : { office: officeName(s, c), newspaper: 'This turn is not finished.' }), decisions };
  });
  // Older campaigns remember what was chosen in a dispatch, but not when.
  const dated = new Set(log.filter((x) => !Array.isArray(x)).map((x) => x.event));
  const undated = Object.entries(s.done).filter(([id]) => !dated.has(id));
  if (undated.length) out.unshift({ turn: 'Before the game kept dates', decisions: undated.map(([event, option]) => dispatch({ do: 'decide', event, option }, c)) });
  return out;
}
