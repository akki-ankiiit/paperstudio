import { Fall } from "./parts";
import { rng, edgeX } from "./random";
import { Hang, Vine } from "./foliage";

const PINKS = ["#efa9b9", "#f6c9d2", "#e58fa4", "#f3b8c6"];
const PETAL = "M5 1.6 L3.8 0.3 C1 2.6 1.2 7 5 10 C8.8 7 9 2.6 6.2 0.3 Z";

function Blossom({ x, y, r = 4, color = PINKS[0], turn = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      {[0, 72, 144, 216, 288].map(a => (
        <ellipse key={a} cx="0" cy={-r * 0.6} rx={r * 0.48} ry={r * 0.62} fill={color} transform={`rotate(${a})`} />
      ))}
      <circle r={r * 0.3} fill="#c9707f" />
    </g>
  );
}

function Branch({ flip, scale = 1 }) {
  const blossoms = [
    [26, 13, 4.2], [44, 20, 3.6], [58, 15, 4.4], [74, 27, 3.8], [90, 24, 4], [104, 34, 3.4],
    [36, 30, 3.2], [66, 40, 3.6], [84, 46, 3], [18, 24, 3.4], [96, 12, 3.2], [52, 52, 3]
  ];
  return (
    <svg className={`env-sway${flip ? " right" : ""}`} width={120 * scale} height={70 * scale} viewBox="0 0 120 70">
      <g transform={flip ? "translate(120 0) scale(-1 1)" : undefined}>
        <path d="M-4 4 Q40 6 70 22 Q92 32 116 36" fill="none" stroke="#4a3430" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M40 10 Q52 26 54 52" fill="none" stroke="#4a3430" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M76 24 Q86 36 86 48" fill="none" stroke="#4a3430" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M60 17 Q78 8 98 10" fill="none" stroke="#4a3430" strokeWidth="1.4" strokeLinecap="round" />
        {blossoms.map(([x, y, r], i) => (
          <Blossom key={i} x={x} y={y} r={r} color={PINKS[i % PINKS.length]} turn={i * 23} />
        ))}
      </g>
    </svg>
  );
}

function Fallen() {
  const rand = rng(52);
  return (
    <div className="fallen-petals">
      {Array.from({ length: 16 }, (_, i) => (
        <svg
          key={i}
          viewBox="0 0 10 10"
          style={{
            left: `${edgeX(rand, 14, 0.15).toFixed(1)}%`,
            bottom: `${(58 + rand() * 24).toFixed(1)}px`,
            transform: `rotate(${(rand() * 360).toFixed(0)}deg) scale(${(0.6 + rand() * 0.4).toFixed(2)})`
          }}
        >
          <path d={PETAL} fill={PINKS[i % PINKS.length]} />
        </svg>
      ))}
    </div>
  );
}

const blossom = (x, y, i, rand) => (
  <>
    <Blossom x={x + 3} y={y + 4} r={4.2 + rand() * 1.4} color={PINKS[i % PINKS.length]} turn={i * 29} />
    <Blossom x={x - 4} y={y + 10} r={3.2 + rand()} color={PINKS[(i + 1) % PINKS.length]} turn={i * 17} />
  </>
);

const strand = { colors: ["#7d9a5a", "#8aa868"], stem: "#4a3430", leaf: [5, 8], w: 0.38, bloom: blossom, gap: [10, 16], stemWidth: 1.1 };

export default function Sakura() {
  return (
    <div className="env-decor sakura" aria-hidden="true">
      <Hang w={40} h={330} speed={7}><Vine height={330} seed={2} x0={10} amp={3} {...strand} /></Hang>
      <Hang w={40} h={220} speed={8} delay={2}><Vine height={220} seed={6} x0={28} amp={3} {...strand} /></Hang>
      <Hang w={40} h={260} side="r" speed={7.5} delay={1}><Vine height={260} seed={4} x0={10} amp={3} {...strand} /></Hang>
      <div className="env-slot slot-tr"><Branch flip scale={0.95} /></div>
      <div className="env-slot slot-ml"><Branch scale={0.6} /></div>
      <Fallen />
      <Fall count={30} seed={77} className="petal-fall" duration={[8, 14]} sway={[18, 38]} spin={180} size={[0.9, 1.4]} band={18} middle={0.35}>
        {i => (
          <svg viewBox="0 0 10 10">
            <path d={PETAL} fill={PINKS[i % PINKS.length]} />
          </svg>
        )}
      </Fall>
    </div>
  );
}
