// Loads the game content from disk, for tests and tools.
import { readFileSync } from 'node:fs';
import { assemble, FILES } from '../docs/js/engine/content.js';

export function readContent() {
  const parts = {};
  for (const f of FILES) parts[f] = JSON.parse(readFileSync(new URL(`../docs/data/${f}.json`, import.meta.url), 'utf8'));
  return assemble(parts);
}
