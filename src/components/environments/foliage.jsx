import { rng } from "./random";

// Botanical building blocks shared by the scenes. Everything is drawn for the
// left edge of the page (x = 0 is the screen edge); <Hang side="r"> mirrors it.

const bez = (t, [x0, y0], [x1, y1], [x2, y2]) => {
  const u = 1 - t;
  return [u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2];
};

const tangent = (t, [x0, y0], [x1, y1], [x2, y2]) => {
  const u = 1 - t;
  return [2 * u * (x1 - x0) + 2 * t * (x2 - x1), 2 * u * (y1 - y0) + 2 * t * (y2 - y1)];
};

const f = n => n.toFixed(1);

/** A lens-shaped leaf whose base sits at (x, y), pointing along `angle`. */
export function Leaf({ x, y, angle, len, w = 0.42, color, vein = true }) {
  return (
    <g transform={`translate(${f(x)} ${f(y)}) rotate(${f(angle)})`}>
      <path d={`M0 0 Q${f(len * 0.5)} ${f(-len * w)} ${f(len)} 0 Q${f(len * 0.5)} ${f(len * w)} 0 0Z`} fill={color} />
      {vein && len > 9 && <path d={`M1 0 L${f(len * 0.88)} 0`} stroke="#00000024" strokeWidth=".7" />}
    </g>
  );
}

/**
 * A curved stem with paired leaflets: ferns, palm fronds, pine boughs.
 * `belly` makes the middle leaflets longest (palms); otherwise they taper to the tip (ferns).
 */
export function Frond({ p0, p1, p2, pairs, lmax, lmin = 2, tilt = 55, w = 0.34, colors, stem, stemWidth = 1.3, belly = false, caps }) {
  const leaflets = [];
  const dots = [];
  for (let i = 1; i <= pairs; i += 1) {
    const t = 0.06 + (i / pairs) * 0.9;
    const [x, y] = bez(t, p0, p1, p2);
    const [tx, ty] = tangent(t, p0, p1, p2);
    const angle = (Math.atan2(ty, tx) * 180) / Math.PI;
    const len = (belly ? lmax * Math.sin(Math.PI * Math.min(0.95, t + 0.15)) : lmax * (1 - 0.8 * t)) + lmin;
    [1, -1].forEach(side => {
      leaflets.push(
        <Leaf
          key={`${i}${side}`}
          x={x}
          y={y}
          angle={angle + side * tilt}
          len={len}
          w={w}
          vein={false}
          color={colors[(i + (side > 0 ? 0 : 1)) % colors.length]}
        />
      );
    });
    if (caps && i % 2 === 0) dots.push(<ellipse key={i} cx={f(x)} cy={f(y - 1.5)} rx={f(len * 0.42)} ry={f(len * 0.18)} fill={caps} />);
  }
  return (
    <g>
      <path d={`M${p0} Q${p1} ${p2}`} fill="none" stroke={stem} strokeWidth={stemWidth} strokeLinecap="round" />
      {leaflets}
      {dots}
    </g>
  );
}

/** A hanging vine that wanders down from the top, with leaves (and optional blooms) along it. */
export function Vine({ height, seed, x0 = 9, amp = 5, leaf = [8, 12], colors, stem, gap = [16, 26], w = 0.42, bloom, stemWidth = 1.3 }) {
  const rand = rng(seed);
  const x = y => x0 + amp * Math.sin(y / 26 + seed);
  let d = "";
  for (let y = -4; y <= height; y += 4) d += `${d ? "L" : "M"}${f(x(y))} ${y} `;
  const parts = [];
  for (let y = 12, i = 0; y < height - 6; y += gap[0] + rand() * (gap[1] - gap[0]), i += 1) {
    const side = i % 2 ? 1 : -1;
    const len = leaf[0] + rand() * (leaf[1] - leaf[0]);
    const taper = 1 - (y / height) * 0.35;
    parts.push(
      <Leaf key={`l${i}`} x={x(y)} y={y} angle={90 - side * (40 + rand() * 30)} len={len * taper} w={w} color={colors[i % colors.length]} />
    );
    if (bloom && i % 2 === 0) parts.push(<g key={`b${i}`}>{bloom(x(y), y, i, rand)}</g>);
  }
  return (
    <g>
      <path d={d} fill="none" stroke={stem} strokeWidth={stemWidth} strokeLinecap="round" strokeLinejoin="round" />
      {parts}
    </g>
  );
}

/** A drooping cone of small flowers, like wisteria. */
export function Raceme({ x, y, len, r = 3.2, colors }) {
  const rand = rng(Math.round(x * 31 + y * 7));
  const dots = [];
  const n = Math.max(5, Math.round(len / (r * 0.9)));
  for (let i = 0; i < n; i += 1) {
    const t = i / (n - 1);
    const rr = r * (1 - t * 0.62);
    dots.push(
      <circle
        key={i}
        cx={f(x + (rand() - 0.5) * r * 1.4 * (1 - t * 0.5))}
        cy={f(y + t * len)}
        r={f(rr)}
        fill={colors[Math.min(colors.length - 1, Math.floor(t * colors.length))]}
      />
    );
  }
  return (
    <g>
      <path d={`M${f(x)} ${f(y - 3)} L${f(x)} ${f(y + len * 0.9)}`} stroke="#6b5a3e" strokeWidth=".7" />
      {dots}
    </g>
  );
}

/** A big broad leaf with a midrib and side veins: banana, canna, hosta. */
export function BigLeaf({ x, y, angle, len, w = 0.3, color, rib = "#ffffff40" }) {
  const veins = [];
  for (let i = 1; i < 9; i += 1) {
    const t = i / 9;
    const half = len * w * Math.sin(Math.PI * t) * 0.9;
    veins.push(<path key={i} d={`M${f(len * t)} 0 L${f(len * t + half * 0.5)} ${f(-half)} M${f(len * t)} 0 L${f(len * t + half * 0.5)} ${f(half)}`} />);
  }
  return (
    <g transform={`translate(${f(x)} ${f(y)}) rotate(${f(angle)})`}>
      <path d={`M0 0 C${f(len * 0.25)} ${f(-len * w * 1.25)} ${f(len * 0.8)} ${f(-len * w * 0.9)} ${f(len)} 0 C${f(len * 0.8)} ${f(len * w * 0.9)} ${f(len * 0.25)} ${f(len * w * 1.25)} 0 0Z`} fill={color} />
      <g stroke={rib} strokeWidth=".8" fill="none">
        <path d={`M0 0 L${f(len * 0.96)} 0`} strokeWidth="1.2" />
        {veins}
      </g>
    </g>
  );
}

/** Five-petal flower. */
export function Bloom({ x, y, r = 4, color, eye = "#c9a85a", turn = 0 }) {
  return (
    <g transform={`translate(${f(x)} ${f(y)}) rotate(${turn})`}>
      {[0, 72, 144, 216, 288].map(a => (
        <ellipse key={a} cx="0" cy={f(-r * 0.6)} rx={f(r * 0.48)} ry={f(r * 0.62)} fill={color} transform={`rotate(${a})`} />
      ))}
      <circle r={f(r * 0.28)} fill={eye} />
    </g>
  );
}

/**
 * Places one swaying piece of foliage against an edge. Drawn for the left edge;
 * side="r" mirrors it. anchor="bottom" sways from the base instead of the top.
 */
// Foliage is drawn at a comfortable working size and shown smaller, so it frames the page without crowding it.
const FOLIAGE_SCALE = 0.68;

export function Hang({ w, h, side = "l", anchor = "top", top, bottom, speed = 7, delay = 0, children }) {
  const right = side === "r";
  const pos = { [right ? "right" : "left"]: 0 };
  if (anchor === "bottom") pos.bottom = bottom ?? 0;
  else pos.top = top ?? 0;
  return (
    <div className="env-slot" style={pos}>
      <svg
        className={`env-sway${right ? " right" : ""}${anchor === "bottom" ? " up" : ""}`}
        width={Math.round(w * FOLIAGE_SCALE)}
        height={Math.round(h * FOLIAGE_SCALE)}
        viewBox={`0 0 ${w} ${h}`}
        overflow="visible"
        style={{ "--sd": `${speed}s`, "--sdel": `${-delay}s` }}
      >
        <g transform={right ? `translate(${w} 0) scale(-1 1)` : undefined}>{children}</g>
      </svg>
    </div>
  );
}
