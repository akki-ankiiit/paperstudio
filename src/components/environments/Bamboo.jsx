import { Fall } from "./parts";
import { rng } from "./random";
import { Hang, Frond } from "./foliage";

const VIEW_H = 1200;

function Stalk({ x, width, color, node, seed, leafSide }) {
  const rand = rng(seed);
  const nodes = [];
  for (let y = VIEW_H - 40 - rand() * 60; y > -40; y -= 95 + rand() * 40) nodes.push(y);
  return (
    <g>
      <rect x={x} y="-10" width={width} height={VIEW_H + 20} fill={color} />
      <rect x={x + width * 0.18} y="-10" width={width * 0.18} height={VIEW_H + 20} fill="#ffffff" opacity=".16" />
      {nodes.map((y, i) => (
        <g key={i}>
          <rect x={x - 0.6} y={y - 1.6} width={width + 1.2} height="3.2" rx="1.4" fill={node} />
          {i % 3 !== 0 && (
            <g transform={`translate(${leafSide > 0 ? x + width : x} ${y})`}>
              {[14, 34, 56, 78].map((a, k) => (
                <path
                  key={k}
                  d="M0 0 Q14 -4.2 36 0 Q14 4.2 0 0 Z"
                  fill={["#6f9a46", "#5f8a3a", "#4f7a30", "#7fa852"][k]}
                  transform={`scale(${leafSide} 1) rotate(${a - 10 * k}) scale(${0.8 + k * 0.15})`}
                />
              ))}
            </g>
          )}
        </g>
      ))}
    </g>
  );
}

function Grove({ side }) {
  const flip = side === "r";
  return (
    <svg className={`grove grove-${side}`} viewBox={`0 0 44 ${VIEW_H}`} preserveAspectRatio={flip ? "xMaxYMax slice" : "xMinYMax slice"}>
      <g transform={flip ? "translate(44 0) scale(-1 1)" : undefined}>
        <Stalk x={14} width={7} color="#a9bf84" node="#8ba366" seed={flip ? 4 : 2} leafSide={1} />
        <Stalk x={-3} width={10} color="#7d9a4f" node="#5f7a38" seed={flip ? 6 : 3} leafSide={1} />
      </g>
    </svg>
  );
}

const spray = { colors: ["#5f8a3a", "#6f9a46", "#4f7a30"], stem: "#6b7a3e", tilt: 32, w: 0.13, lmin: 8, belly: true };

export default function Bamboo() {
  return (
    <div className="env-decor bamboo" aria-hidden="true">
      <Grove side="l" />
      <Grove side="r" />
      <Hang w={120} h={150} speed={8}>
        <Frond p0={[-6, -4]} p1={[70, 10]} p2={[110, 110]} pairs={9} lmax={30} {...spray} />
        <Frond p0={[-6, -4]} p1={[36, 30]} p2={[40, 140]} pairs={8} lmax={26} {...spray} />
      </Hang>
      <Hang w={110} h={130} side="r" speed={9} delay={3}>
        <Frond p0={[-6, -4]} p1={[64, 8]} p2={[100, 96]} pairs={8} lmax={28} {...spray} />
        <Frond p0={[-6, -4]} p1={[32, 26]} p2={[36, 124]} pairs={7} lmax={24} {...spray} />
      </Hang>
      <Fall count={16} seed={19} className="leaf-fall bamboo-leaf" duration={[13, 19]} sway={[16, 30]} spin={90} size={[1.1, 1.6]} band={16} middle={0.2}>
        {i => (
          <svg viewBox="0 0 24 6">
            <path d="M1 3 Q10 0 23 3 Q10 6 1 3 Z" fill={i % 2 ? "#8aa95a" : "#b4b862"} />
          </svg>
        )}
      </Fall>
    </div>
  );
}
