import { rng, edgeX } from "./random";

const between = (rand, lo, hi) => lo + rand() * (hi - lo);

/**
 * Things that drift down the page: leaves, petals, snow, rain.
 * The outer span falls, the inner span sways, so the two motions compose freely.
 * Negative delays scatter the particles, and pausing freezes them mid-air.
 */
export function Fall({ count, seed, className, duration: [dMin, dMax], sway = [8, 22], spin = 0, size = [1, 1], band, middle, children }) {
  const rand = rng(seed);
  return Array.from({ length: count }, (_, i) => {
    const t = between(rand, dMin, dMax);
    const s = between(rand, size[0], size[1]);
    const style = {
      "--x": `${edgeX(rand, band, middle).toFixed(2)}%`,
      "--t": `${t.toFixed(2)}s`,
      "--d": `${(-rand() * t).toFixed(2)}s`,
      "--sway": `${between(rand, sway[0], sway[1]).toFixed(1)}px`,
      "--st": `${between(rand, 2.4, 4.6).toFixed(2)}s`,
      "--spin": `${((rand() < 0.5 ? -1 : 1) * spin * between(rand, 0.5, 1)).toFixed(0)}deg`,
      "--s": s.toFixed(2)
    };
    return (
      <span key={i} className={`fall ${className}`} style={style}>
        <span className="fall-sway">{children(i, rand)}</span>
      </span>
    );
  });
}
