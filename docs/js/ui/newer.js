// The site can change while a game is open. This says so, and leaves it to the player when to reload.
import { BUILD, COMMITTED } from '../engine/version.js';
import { h } from './dom.js';

const MINUTE = 60_000;
/** GitHub lets browsers keep a file for ten minutes. A reload before that could mix old files with new ones. */
const PATIENCE = 11 * MINUTE;

/** Reads what the site has now: { build, committed }, or null. */
export function readVersion(text) {
  const build = /BUILD = '([^']+)'/.exec(text)?.[1]; const committed = /COMMITTED = '([^']+)'/.exec(text)?.[1];
  return build && committed ? { build, committed } : null;
}
export const isNewer = (there, here = COMMITTED) => !!there && there.committed > here;

export function watchForNewer(place, { every = 10 * MINUTE, url = 'js/engine/version.js' } = {}) {
  let last = Date.now();
  async function look() {
    if (document.hidden || !place.hidden || Date.now() - last < PATIENCE) return;
    last = Date.now() - PATIENCE + every;
    try {
      const there = readVersion(await (await fetch(`${url}?at=${Date.now()}`, { cache: 'no-store' })).text());
      if (!isNewer(there)) return;
      place.replaceChildren(there.build === BUILD ? 'The game has been improved.' : `Version ${there.build} of the game is out.`, ' Your campaign is kept. ',
        h('button', { type: 'button', class: 'link', onclick: () => location.reload() }, 'Reload'), h('button', { type: 'button', class: 'link', onclick: () => { place.hidden = true; last = Infinity; } }, 'Later'));
      place.hidden = false;
    } catch { /* no connection: then there is nothing new either */ }
  }
  setInterval(look, MINUTE);
  document.addEventListener('visibilitychange', look);
}
