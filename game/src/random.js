// Deterministic seeded randomness: same seed, same maze, every machine.
export function hashSeed(text) {
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
export function makeRandom(seed) {
  let state = (typeof seed === 'string' ? hashSeed(seed) : seed >>> 0) || 2654435769;
  function nextFloat() {
    state ^= state << 13; state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  }
  function nextInt(limit) { return Math.floor(nextFloat() * limit); }
  function range(low, high) { return low + nextFloat() * (high - low); }
  function pick(items) { return items[nextInt(items.length)]; }
  function shuffle(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = nextInt(i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  return { nextFloat, nextInt, range, pick, shuffle };
}
// Stable per-cell jitter so hand-inked walls never swim between frames.
export function cellJitter(seed, x, y, salt) {
  let h = (seed ^ Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263)
    ^ Math.imul(salt + 1, 2246822519)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) % 1000) / 1000 - 0.5;
}
