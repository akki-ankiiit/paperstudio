import { rng } from "./random";

const MOSS = ["#5d6b3e", "#7a8650", "#53613a", "#6a7746"];
const FERN = ["#4e6b45", "#5a7a4f", "#486340"];
const LEAF = ["#6f8a5a", "#5f7b4e", "#7d9565"];
const PETAL = ["#d9b8b5", "#efe6d2", "#b7a9c9"];

const bez = (t, [x0, y0], [x1, y1], [x2, y2]) => {
  const u = 1 - t;
  return [u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2];
};

const tangent = (t, [x0, y0], [x1, y1], [x2, y2]) => {
  const u = 1 - t;
  return [2 * u * (x1 - x0) + 2 * t * (x2 - x1), 2 * u * (y1 - y0) + 2 * t * (y2 - y1)];
};

function Frond({ p0, p1, p2, pairs, lmax, tilt = 55 }) {
  const leaflets = [];
  for (let i = 1; i <= pairs; i += 1) {
    const t = 0.08 + (i / pairs) * 0.88;
    const [x, y] = bez(t, p0, p1, p2);
    const [tx, ty] = tangent(t, p0, p1, p2);
    const angle = (Math.atan2(ty, tx) * 180) / Math.PI;
    const length = lmax * (1 - 0.8 * t) + 2;
    [1, -1].forEach(side => {
      leaflets.push(
        <ellipse
          key={`${i}${side}`}
          cx={x}
          cy={y}
          rx={length / 2}
          ry={length * 0.17}
          fill={FERN[(i + (side > 0 ? 0 : 1)) % FERN.length]}
          transform={`rotate(${angle + side * tilt} ${x} ${y}) translate(${length / 2} 0)`}
        />
      );
    });
  }
  return (
    <g>
      <path d={`M${p0} Q${p1} ${p2}`} fill="none" stroke="#3f5838" strokeWidth="1.2" strokeLinecap="round" />
      {leaflets}
    </g>
  );
}

function Leaf({ x, y, angle, size = 7, color }) {
  return (
    <path
      d={`M0 0 Q${size * 0.5} ${-size * 0.42} ${size} 0 Q${size * 0.5} ${size * 0.42} 0 0Z`}
      fill={color}
      transform={`translate(${x} ${y}) rotate(${angle})`}
    />
  );
}

function Vine({ height, seed, flip, width = 26 }) {
  const rand = rng(seed);
  const x = y => 8 + 4 * Math.sin(y / 22 + seed);
  let d = "";
  for (let y = -4; y <= height; y += 4) d += `${d ? "L" : "M"}${x(y).toFixed(1)} ${y} `;
  const leaves = [];
  for (let y = 18, i = 0; y < height - 10; y += 26 + rand() * 12, i += 1) {
    const side = i % 2 ? 1 : -1;
    leaves.push(
      <Leaf key={y} x={x(y)} y={y} angle={90 + side * (38 + rand() * 30)} size={6 + rand() * 3} color={LEAF[i % LEAF.length]} />
    );
  }
  return (
    <svg className="garden-part sway" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <g transform={flip ? `translate(${width} 0) scale(-1 1)` : undefined}>
        <path d={d} fill="none" stroke="#4a6240" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
        {leaves}
      </g>
    </svg>
  );
}

function SideFern({ height, flip, pairs, lmax, p1x, className }) {
  const width = 30;
  return (
    <svg className={`garden-part sway ${className}`} width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <g transform={flip ? `translate(${width} 0) scale(-1 1)` : undefined}>
        <Frond p0={[4, -6]} p1={[p1x, height * 0.42]} p2={[9, height - 6]} pairs={pairs} lmax={lmax} />
      </g>
    </svg>
  );
}

function Flower({ x, y, r, color }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 1, 2, 3, 4].map(i => (
        <ellipse key={i} cx="0" cy={-r * 0.62} rx={r * 0.46} ry={r * 0.62} fill={color} transform={`rotate(${i * 72})`} />
      ))}
      <circle r={r * 0.28} fill="#c9a85a" />
    </g>
  );
}

const MOSS_W = 390;
const MOSS_H = 60;

function buildMoss() {
  const rand = rng(7);
  const rise = x => {
    const edge = Math.min(x, MOSS_W - x);
    return 7 + 32 * Math.exp(-((edge / 16) ** 2));
  };
  const back = [];
  const dots = [];
  const front = [];
  for (let x = -4; x <= MOSS_W + 4; x += 7 + rand() * 4) {
    const h = rise(x) + rand() * 5;
    back.push({ x, y: MOSS_H - h + 5, r: 5 + rand() * 4, c: MOSS[Math.floor(rand() * MOSS.length)] });
    if (rand() > 0.35) dots.push({ x: x + rand() * 6 - 3, y: MOSS_H - h + 2 + rand() * 4, r: 0.8 + rand() * 0.8 });
  }
  for (let x = 2; x <= MOSS_W; x += 11 + rand() * 9) {
    const h = rise(x) * 0.55 + rand() * 3;
    front.push({ x, y: MOSS_H - h + 3, r: 3.4 + rand() * 2.6, c: MOSS[1 + Math.floor(rand() * 3) % 3] });
  }
  const flowers = [14, 33, 72, 118, 171, 226, 281, 333, 358, 376].map((x, i) => ({
    x: x + rand() * 6,
    y: MOSS_H - rise(x) - 1 + rand() * 4,
    r: 2.8 + rand() * 1.2,
    c: PETAL[i % PETAL.length]
  }));
  const leaves = [20, 52, 96, 150, 208, 262, 318, 350].map((x, i) => ({
    x,
    y: MOSS_H - rise(x) + 2,
    angle: -(20 + rand() * 120),
    size: 7 + rand() * 4,
    c: LEAF[i % LEAF.length]
  }));
  return { back, dots, front, flowers, leaves };
}

const moss = buildMoss();

export function Moss() {
  return (
    <svg
      className="garden-moss"
      viewBox={`0 0 ${MOSS_W} ${MOSS_H}`}
      preserveAspectRatio="xMidYMax slice"
    >
      {moss.back.map((m, i) => <circle key={i} cx={m.x} cy={m.y} r={m.r} fill={m.c} />)}
      <rect x="-10" y={MOSS_H - 4} width={MOSS_W + 20} height="8" fill={MOSS[0]} />
      {moss.dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#9aa66a" opacity=".55" />)}
      {moss.leaves.map((l, i) => <Leaf key={i} x={l.x} y={l.y} angle={l.angle} size={l.size} color={l.c} />)}
      {moss.flowers.map((f, i) => <Flower key={i} x={f.x} y={f.y} r={f.r} color={f.c} />)}
      {moss.front.map((m, i) => <circle key={i} cx={m.x} cy={m.y} r={m.r} fill={m.c} />)}
    </svg>
  );
}

export function Butterfly({ className, wing, edge }) {
  const upper = "M8 7 C6 1 1 0 1.2 5 C1.4 8.2 5.5 8.6 8 7Z";
  const lower = "M8 7 C5.6 8.4 3.2 11.5 5.2 12.8 C7 13.3 8 9.5 8 7Z";
  return (
    <svg className={`butterfly ${className}`} width="16" height="14" viewBox="0 0 16 14">
      <g className="wing wing-l">
        <path d={upper} fill={wing} stroke={edge} strokeWidth=".5" />
        <path d={lower} fill={wing} stroke={edge} strokeWidth=".5" />
      </g>
      <g className="wing wing-r">
        <g transform="translate(16 0) scale(-1 1)">
          <path d={upper} fill={wing} stroke={edge} strokeWidth=".5" />
          <path d={lower} fill={wing} stroke={edge} strokeWidth=".5" />
        </g>
      </g>
      <rect x="7.6" y="3.4" width=".9" height="7.6" rx=".45" fill="#4a4036" />
    </svg>
  );
}

export default function Garden() {
  return (
    <div className="garden" aria-hidden="true">
      <div className="garden-slot slot-vine-l"><Vine height={250} seed={3} /></div>
      <div className="garden-slot slot-vine-r"><Vine height={170} seed={5} flip /></div>
      <div className="garden-slot slot-fern-l"><SideFern height={170} pairs={13} lmax={13} p1x={21} className="d1" /></div>
      <div className="garden-slot slot-fern-r"><SideFern height={140} pairs={11} lmax={12} p1x={19} flip className="d2" /></div>
      <Moss />
      <Butterfly className="bf-a" wing="#efe6d2" edge="#b98f6a" />
      <Butterfly className="bf-b" wing="#b7a9c9" edge="#6f6486" />
    </div>
  );
}
