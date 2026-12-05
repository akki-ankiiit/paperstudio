import { Fall } from "./parts";
import { rng, edgeRise } from "./random";
import { Hang, Frond } from "./foliage";

const DRIFT_W = 390;
const DRIFT_H = 84;

function buildDrift() {
  const rand = rng(12);
  const rise = edgeRise(DRIFT_W, 62, 20, 20);
  let back = `M-10 ${DRIFT_H + 2}`;
  let front = back;
  for (let x = -10; x <= DRIFT_W + 10; x += 10) {
    back += ` L${x} ${(DRIFT_H - rise(x) - 3 - rand() * 3).toFixed(1)}`;
    front += ` L${x} ${(DRIFT_H - rise(x) + 6 - rand() * 2).toFixed(1)}`;
  }
  back += ` L${DRIFT_W + 10} ${DRIFT_H + 2} Z`;
  front += ` L${DRIFT_W + 10} ${DRIFT_H + 2} Z`;
  const glints = Array.from({ length: 16 }, () => {
    const x = rand() * DRIFT_W;
    return { x, y: DRIFT_H - rise(x) + 9 + rand() * 6 };
  });
  return { back, front, glints };
}

const drift = buildDrift();

function Drift() {
  return (
    <svg className="env-ground" viewBox={`0 0 ${DRIFT_W} ${DRIFT_H}`} preserveAspectRatio="xMidYMax slice" style={{ height: DRIFT_H }}>
      <path d={drift.back} fill="#e3ebf3" stroke="#c6d3e0" strokeWidth="1" strokeLinejoin="round" />
      <path d={drift.front} fill="#fbfdff" stroke="#d7e1eb" strokeWidth=".8" strokeLinejoin="round" />
      {drift.glints.map((g, i) => <circle key={i} cx={g.x} cy={g.y} r=".8" fill="#bcd0e6" />)}
    </svg>
  );
}

function Crystal() {
  return (
    <svg viewBox="-6 -6 12 12" className="crystal">
      {[0, 60, 120].map(r => (
        <g key={r} transform={`rotate(${r})`}>
          <path d="M0 -5 V5 M-1.4 -3.6 L0 -2.4 L1.4 -3.6 M-1.4 3.6 L0 2.4 L1.4 3.6" />
        </g>
      ))}
    </svg>
  );
}

const PINE = ["#2e4a3a", "#3b5a44", "#264034"];
const bough = { colors: PINE, stem: "#3a2c20", stemWidth: 2.4, tilt: 50, w: 0.2, lmin: 7, caps: "#fbfdffe6" };

function Icicles({ count, seed }) {
  const rand = rng(seed);
  let x = 2;
  const items = [];
  for (let i = 0; i < count; i += 1) {
    const len = 10 + rand() * 30;
    items.push(<path key={i} d={`M${x} 0 L${x + 3.5} ${len} L${x + 7} 0 Z`} />);
    x += 6 + rand() * 7;
  }
  return <g fill="#e8f1fa" stroke="#b6c9dc" strokeWidth=".6" opacity=".95">{items}</g>;
}

export default function Snow() {
  return (
    <div className="env-decor snow" aria-hidden="true">
      <Hang w={120} h={290} speed={9}>
        <Frond p0={[-6, -4]} p1={[56, 40]} p2={[40, 280]} pairs={38} lmax={16} {...bough} />
        <Frond p0={[-6, -4]} p1={[80, 0]} p2={[118, 40]} pairs={22} lmax={14} {...bough} />
        <Icicles count={9} seed={3} />
      </Hang>
      <Hang w={110} h={230} side="r" speed={10} delay={4}>
        <Frond p0={[-6, -4]} p1={[52, 34]} p2={[34, 220]} pairs={32} lmax={15} {...bough} />
        <Frond p0={[-6, -4]} p1={[70, 2]} p2={[106, 34]} pairs={18} lmax={13} {...bough} />
        <Icicles count={8} seed={8} />
      </Hang>
      <Drift />
      <Fall count={52} seed={5} className="flake-fall" duration={[9, 18]} sway={[12, 30]} spin={60} size={[0.7, 1.6]} band={20} middle={0.4}>
        {i => (i % 4 === 0 ? <Crystal /> : <span className="flake" />)}
      </Fall>
    </div>
  );
}
