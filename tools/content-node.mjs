// Loads the game content from disk, for tests and tools.
import { readFileSync } from 'node:fs';
import { assemble, filesFor } from '../docs/js/engine/content.js';

export const readData = (path) => JSON.parse(readFileSync(new URL(`../docs/data/${path}`, import.meta.url), 'utf8'));
export const readContent = (chapter = '1918') => assemble(Object.fromEntries(filesFor(chapter).map(([name, path]) => [name, readData(path)])), chapter);
