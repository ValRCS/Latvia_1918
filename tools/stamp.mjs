// Writes the version (from package.json) and the present time into the game, where the first
// screen shows them. The pre-commit hook runs this, so the time is that of the last commit
// that changed the game. By hand: npm run stamp
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const { version } = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
const time = `${new Date().toISOString().slice(0, 16)}Z`;
writeFileSync(new URL('docs/js/engine/version.js', root), `// Written by tools/stamp.mjs at every commit that changes the game. Change the number in package.json.
export const BUILD = '${version}';
export const COMMITTED = '${time}';
`);
console.log(`Version ${version}, ${time}`);
