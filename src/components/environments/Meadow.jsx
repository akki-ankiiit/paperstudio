import { rng, edgeX, edgeRise } from "./random";
import { Hang } from "./foliage";

const W = 390;
const H = 104;
const GREENS = ["#6f8a4a", "#5d7a3e", "#86a05a", "#4f6b36", "#7b9450"];

function buildGrass() {
  const rand = rng(64);
  const rise = edgeRise(W, 64, 34, 22);
  const clumps = [[], [], []];
  for (let x = -4; x <= W + 4; x += 2.5 + rand() * 3) {
    const h = rise(x) * (0.85 + rand() * 0.2);
    const lean = (rand() - 0.5) * h * 0.5;
    const w = 2 + rand() * 1.6;
    const d = `M${x.toFixed(1)} ${H} Q${(x + lean * 0.3).toFixed(1)} ${(H - h * 0.6).toFixed(1)} ${(x + lean).toFixed(1)} ${(H - h).toFixed(1)} Q${(x + lean * 0.25 + w).toFixed(1)} ${(H - h * 0.5).toFixed(1)} ${(x + w).toFixed(1)} ${H} Z`;
    clumps[Math.floor(rand() * 3)].push({ d, c: GREENS[Math.floor(rand() * GREENS.length)] });
  }
  const flowers = [12, 30, 52, 338, 360, 378].map((x, i) => {
    const h = rise(x) * 0.85;
    return { x, y: H - h, puff: i % 2 === 0 };
  });
  return { clumps, flowers };
}

const grass = buildGrass();

function Grass() {
  return (
    <svg className="env-ground grass" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" style={{ height: H }}>
      {grass.flowers.map((f, i) => (
        <g key={i}>
          <path d={`M${f.x} ${H} Q${f.x - 2} ${(H + f.y) / 2} ${f.x} ${f.y}`} stroke="#5d7a3e" strokeWidth=".9" fill="none" />
          {f.puff
            ? <circle cx={f.x} cy={f.y} r="3.4" fill="#f6f3e6" stroke="#d9d4bf" strokeWidth=".5" strokeDasharray=".8 .8" />
            : <circle cx={f.x} cy={f.y} r="2.4" fill="#e7c95a" stroke="#c9a33a" strokeWidth=".5" />}
        </g>
      ))}
      {grass.clumps.map((blades, k) => (
        <g key={k} className={`grass-clump gc-${k}`}>
          {blades.map((b, i) => <path key={i} d={b.d} fill={b.c} />)}
        </g>
      ))}
    </svg>
  );
}

function Fireflies() {
  const rand = rng(88);
  return Array.from({ length: 24 }, (_, i) => (
    <span
      key={i}
      className="firefly"
      style={{
        left: `${edgeX(rand, 16, 0.2).toFixed(1)}%`,
        top: `${(30 + rand() * 62).toFixed(1)}%`,
        "--dx": `${((rand() - 0.5) * 40).toFixed(0)}px`,
        "--dy": `${((rand() - 0.5) * 50).toFixed(0)}px`,
        "--t": `${(7 + rand() * 6).toFixed(1)}s`,
        "--g": `${(2 + rand() * 2.4).toFixed(1)}s`,
        "--d": `${(-rand() * 12).toFixed(1)}s`
      }}
    />
  ));
}

function Reeds({ w, h, seed }) {
  const rand = rng(seed);
  const blades = [];
  for (let i = 0; i < 16; i += 1) {
    const x = rand() * w * 0.55;
    const len = h * (0.4 + rand() * 0.6);
    const lean = 6 + rand() * (w * 0.5);
    const bw = 2.4 + rand() * 2.2;
    blades.push({
      d: `M${x.toFixed(1)} ${h} Q${(x + lean * 0.2).toFixed(1)} ${(h - len * 0.6).toFixed(1)} ${(x + lean).toFixed(1)} ${(h - len).toFixed(1)} Q${(x + lean * 0.15 + bw).toFixed(1)} ${(h - len * 0.55).toFixed(1)} ${(x + bw).toFixed(1)} ${h} Z`,
      c: GREENS[i % GREENS.length]
    });
  }
  const tails = [0.3, 0.5, 0.75].map(k => {
    const x = 8 + rand() * w * 0.4;
    const top = h * (1 - k) + 10;
    return { x, top, lean: 4 + rand() * 10 };
  });
  return (
    <>
      {tails.map((t, i) => (
        <g key={i}>
          <path d={`M${t.x} ${h} Q${t.x + t.lean * 0.3} ${(h + t.top) / 2} ${t.x + t.lean} ${t.top}`} stroke="#6b7a3e" strokeWidth="1.4" fill="none" />
          <rect x={t.x + t.lean - 2.6} y={t.top - 4} width="5.2" height="22" rx="2.6" fill="#7a5233" />
        </g>
      ))}
      {blades.map((b, i) => <path key={i} d={b.d} fill={b.c} />)}
    </>
  );
}

export default function Meadow() {
  return (
    <div className="env-decor meadow" aria-hidden="true">
      <div className="ground-plants">
        <Hang w={70} h={380} anchor="bottom" speed={6}><Reeds w={70} h={380} seed={4} /></Hang>
        <Hang w={70} h={300} anchor="bottom" side="r" speed={7} delay={2}><Reeds w={70} h={300} seed={9} /></Hang>
      </div>
      <Grass />
      <div className="glows"><Fireflies /></div>
    </div>
  );
}
