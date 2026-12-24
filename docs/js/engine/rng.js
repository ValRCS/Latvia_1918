// Seeded random numbers. The generator state lives inside the game state,
// so a reloaded save continues exactly as the original campaign would have.

export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  for (const ch of String(text)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Uniform number in [0, 1). Advances s.rng. */
export function rand(s) {
  s.rng = (s.rng + 0x6d2b79f5) >>> 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const between = (s, lo, hi) => lo + (hi - lo) * rand(s);
export const pick = (s, list) => list[Math.floor(rand(s) * list.length)];

/** Roughly normal noise with the given standard deviation. */
export function noise(s, sd) {
  return (rand(s) + rand(s) + rand(s) - 1.5) * 2 * sd;
}
