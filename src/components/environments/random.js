/** Seeded PRNG so every render (and every reload) lays the scene out the same way. */
export function rng(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (rand, lo, hi) => lo + rand() * (hi - lo);

/** Mostly in the side bands so the writing column stays clear; a few wander across. */
export function edgeX(rand, band = 15, middle = 0.2) {
  if (rand() < middle) return between(rand, band, 100 - band);
  const x = rand() * band;
  return rand() < 0.5 ? x : 100 - x;
}

/** A ground line that rises toward both edges and stays low in the middle. */
export const edgeRise = (width, low, high, reach = 16) => x => {
  const edge = Math.min(x, width - x);
  return low + high * Math.exp(-((edge / reach) ** 2));
};
