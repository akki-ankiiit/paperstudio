import { Hang, Frond } from "./foliage";

const PERIOD = 200;
const SWELLS = 3;


/** The same swells repeated in each half, so sliding by half its width loops seamlessly. */
function wavePath(amp, base, height, phase = 0) {
  let crest = "";
  for (let x = 0; x <= PERIOD * 2; x += 4) {
    const y = base + amp * Math.sin(((x / PERIOD) * 2 * SWELLS + phase) * Math.PI);
    crest += `${crest ? " L" : "M"}${x} ${y.toFixed(2)}`;
  }
  return { crest, body: `${crest} L${PERIOD * 2} ${height} L0 ${height} Z` };
}

const H = 96;
const LAYERS = [
  { className: "wave-back", amp: 5, base: 18, phase: 0.3, fill: "#7fb6bb", foam: "#e9f4f1" },
  { className: "wave-mid", amp: 6, base: 34, phase: 1.1, fill: "#4c929c", foam: "#f2f8f5" },
  { className: "wave-front", amp: 5, base: 50, phase: 0.7, fill: "#2f6f7e", foam: "#ffffff" }
].map(layer => ({ ...layer, ...wavePath(layer.amp, layer.base, H, layer.phase) }));

function Waves() {
  return (
    <div className="sea" style={{ height: H }}>
      {LAYERS.map(l => (
        <svg key={l.className} className={`wave ${l.className}`} viewBox={`0 0 ${PERIOD * 2} ${H}`} preserveAspectRatio="none">
          <path d={l.body} fill={l.fill} />
          <path d={l.crest} fill="none" stroke={l.foam} strokeWidth="2.2" strokeLinecap="round" opacity=".8" vectorEffect="non-scaling-stroke" />
        </svg>
      ))}
    </div>
  );
}

function Gull({ className }) {
  return (
    <svg className={`gull ${className}`} width="18" height="9" viewBox="0 0 18 9">
      <path className="gull-wings" d="M1 6 Q5 0 9 5 Q13 0 17 6" fill="none" stroke="#4a5560" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Shore() {
  return (
    <>
      <svg className="shell shell-l" width="18" height="16" viewBox="0 0 18 16">
        <path d="M9 15 L1.5 6 Q9 -3 16.5 6 Z" fill="#efd9c4" stroke="#c49c80" strokeWidth=".8" strokeLinejoin="round" />
        <path d="M9 15 L5 4 M9 15 L9 2.2 M9 15 L13 4" stroke="#c49c80" strokeWidth=".7" />
      </svg>
      <svg className="shell star-r" width="20" height="20" viewBox="-10 -10 20 20">
        <path
          d="M0 -9 L2.2 -3 L8.6 -2.8 L3.6 1.2 L5.4 7.4 L0 3.8 L-5.4 7.4 L-3.6 1.2 L-8.6 -2.8 L-2.2 -3 Z"
          fill="#e59a6c"
          stroke="#c0704a"
          strokeWidth=".8"
          strokeLinejoin="round"
        />
      </svg>
    </>
  );
}

const PALM = ["#3f7a4a", "#4e8c55", "#5f9a5c", "#477f4c"];
const palm = { colors: PALM, stem: "#6b5a34", stemWidth: 2.2, tilt: 58, w: 0.1, lmin: 6, belly: true };

export default function Seaside() {
  return (
    <div className="env-decor seaside" aria-hidden="true">
      <Hang w={130} h={230} speed={8}>
        <Frond p0={[-8, -6]} p1={[60, 14]} p2={[30, 220]} pairs={22} lmax={26} {...palm} />
        <Frond p0={[-8, -6]} p1={[96, -4]} p2={[126, 60]} pairs={18} lmax={22} {...palm} />
      </Hang>
      <Hang w={120} h={190} side="r" speed={9} delay={3}>
        <Frond p0={[-8, -6]} p1={[56, 12]} p2={[28, 180]} pairs={19} lmax={24} {...palm} />
        <Frond p0={[-8, -6]} p1={[88, -4]} p2={[116, 52]} pairs={16} lmax={20} {...palm} />
      </Hang>
      <Gull className="gull-a" />
      <Gull className="gull-b" />
      <Shore />
      <Waves />
    </div>
  );
}
