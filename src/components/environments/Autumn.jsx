import { Fall } from "./parts";
import { rng, edgeRise } from "./random";
import { Hang, Vine } from "./foliage";

const COLORS = ["#c4622d", "#d98f2b", "#a8442a", "#e0b04a", "#9a5a2a", "#b8752f"];

const MAPLE =
  "M10 1 L11.6 5.2 L14.6 3.6 L13.8 7.6 L18.4 7 L16 10.2 L18.6 12 L13.4 12.6 L14.2 16 L10.6 13.6 L10.4 19 L9.6 19 L9.4 13.6 L5.8 16 L6.6 12.6 L1.4 12 L4 10.2 L1.6 7 L6.2 7.6 L5.4 3.6 L8.4 5.2 Z";
const OVAL = "M10 1 C15.5 5 15.5 13 10 19 C4.5 13 4.5 5 10 1 Z";

export function AutumnLeaf({ maple, color, ...rest }) {
  return (
    <g {...rest}>
      <path d={maple ? MAPLE : OVAL} fill={color} />
      <path d="M10 4 L10 19" stroke="#00000026" strokeWidth=".8" />
    </g>
  );
}

const PILE_W = 390;
const PILE_H = 84;

function buildPile() {
  const rand = rng(23);
  const rise = edgeRise(PILE_W, 58, 26, 18);
  const leaves = [];
  for (let x = -6; x <= PILE_W + 6; x += 4 + rand() * 6) {
    const h = rise(x);
    const layers = Math.ceil(h / 14);
    for (let k = 0; k < layers; k += 1) {
      leaves.push({
        x: x + rand() * 6 - 3,
        y: PILE_H - h + 4 + rand() * h,
        r: rand() * 360,
        s: 0.45 + rand() * 0.45,
        c: COLORS[Math.floor(rand() * COLORS.length)],
        maple: rand() < 0.55
      });
    }
  }
  return leaves.sort((a, b) => a.y - b.y);
}

const pile = buildPile();

function Pile() {
  return (
    <svg className="env-ground" viewBox={`0 0 ${PILE_W} ${PILE_H}`} preserveAspectRatio="xMidYMax slice" style={{ height: PILE_H }}>
      {pile.map((l, i) => (
        <AutumnLeaf
          key={i}
          maple={l.maple}
          color={l.c}
          transform={`translate(${l.x.toFixed(1)} ${l.y.toFixed(1)}) rotate(${l.r.toFixed(0)}) scale(${l.s.toFixed(2)}) translate(-10 -10)`}
        />
      ))}
    </svg>
  );
}

const maple = (x, y, i, rand) => (
  <AutumnLeaf
    maple
    color={COLORS[(i + 2) % COLORS.length]}
    transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(rand() * 70 - 35).toFixed(0)}) scale(${(0.8 + rand() * 0.35).toFixed(2)}) translate(-10 -2)`}
  />
);

const vine = { colors: COLORS, stem: "#5b3a24", leaf: [9, 13], w: 0.4, bloom: maple, gap: [14, 22] };

export default function Autumn() {
  return (
    <div className="env-decor autumn" aria-hidden="true">
      <Hang w={46} h={340} speed={7}><Vine height={340} seed={3} {...vine} /></Hang>
      <Hang w={40} h={200} speed={8.5} delay={3}><Vine height={200} seed={8} x0={26} amp={4} {...vine} /></Hang>
      <Hang w={46} h={270} side="r" speed={7.5} delay={1}><Vine height={270} seed={5} {...vine} /></Hang>
      <Hang w={40} h={160} side="r" speed={6} delay={2}><Vine height={160} seed={11} x0={26} amp={3} {...vine} /></Hang>
      <Pile />
      <Fall count={24} seed={31} className="leaf-fall" duration={[10, 17]} sway={[16, 34]} spin={120} size={[0.85, 1.3]} band={18} middle={0.3}>
        {(i, rand) => (
          <svg viewBox="0 0 20 20">
            <AutumnLeaf maple={rand() < 0.6} color={COLORS[i % COLORS.length]} />
          </svg>
        )}
      </Fall>
    </div>
  );
}
