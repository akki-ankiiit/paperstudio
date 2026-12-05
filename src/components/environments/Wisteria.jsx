import { Fall } from "./parts";
import { rng } from "./random";
import { Hang, Vine, Raceme, Leaf } from "./foliage";

const LILAC = ["#7e5fb0", "#9b7fc4", "#b49ad6", "#cdb8e8", "#e4d8f3"];
const LEAVES = ["#6f8a4a", "#5d7a3e", "#7f9a56"];

/** A twisting woody branch along the top edge, dripping with flower cones. */
function Canopy({ w, seed }) {
  const rand = rng(seed);
  const racemes = [];
  const leaves = [];
  for (let x = 4, i = 0; x < w; x += 9 + rand() * 9, i += 1) {
    const reach = 1 - x / w;
    racemes.push({ x, y: 6 + rand() * 8, len: 34 + reach * 70 + rand() * 30, r: 3.4 + reach * 1.6 });
    if (i % 2 === 0) leaves.push({ x: x + 4, y: 6 + rand() * 4, angle: 60 + rand() * 60, len: 12 + rand() * 6, c: LEAVES[i % 3] });
  }
  return (
    <>
      <path d={`M-6 6 Q${w * 0.4} 18 ${w} 4`} fill="none" stroke="#6b5a3e" strokeWidth="3" strokeLinecap="round" />
      {racemes.map((r, i) => <Raceme key={i} x={r.x} y={r.y} len={r.len} r={r.r} colors={LILAC} />)}
      {leaves.map((l, i) => <Leaf key={i} x={l.x} y={l.y} angle={l.angle} len={l.len} color={l.c} />)}
    </>
  );
}

const cone = (x, y, i, rand) => i % 2 === 0 && <Raceme x={x + 5} y={y + 2} len={30 + rand() * 26} r={3.6} colors={LILAC} />;
const vine = { colors: LEAVES, stem: "#6b5a3e", leaf: [9, 13], w: 0.36, bloom: cone, gap: [18, 26], stemWidth: 1.6 };

export default function Wisteria() {
  return (
    <div className="env-decor wisteria" aria-hidden="true">
      <Hang w={150} h={200} speed={9}><Canopy w={150} seed={3} /></Hang>
      <Hang w={130} h={190} side="r" speed={10} delay={4}><Canopy w={130} seed={7} /></Hang>
      <Hang w={44} h={420} top={60} speed={7} delay={1}><Vine height={420} seed={2} x0={8} amp={4} {...vine} /></Hang>
      <Hang w={44} h={340} top={60} side="r" speed={8} delay={2}><Vine height={340} seed={5} x0={8} amp={4} {...vine} /></Hang>
      <Fall count={22} seed={13} className="petal-fall" duration={[9, 15]} sway={[14, 30]} spin={140} size={[0.9, 1.5]} band={18} middle={0.3}>
        {i => (
          <svg viewBox="0 0 10 10">
            <ellipse cx="5" cy="5" rx="3.2" ry="4.4" fill={LILAC[1 + (i % 4)]} />
          </svg>
        )}
      </Fall>
    </div>
  );
}
