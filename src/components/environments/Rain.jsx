import { Fall } from "./parts";
import { rng, edgeX } from "./random";
import { Hang, Vine } from "./foliage";

const IVY = ["#2f4a3a", "#3d5c47", "#4a6b52", "#365443"];

function Beads() {
  const rand = rng(41);
  return Array.from({ length: 34 }, (_, i) => {
    const size = 5 + rand() * 7;
    const side = i % 2 ? "right" : "left";
    const drip = i % 3 === 1;
    const style = {
      [side]: `${(2 + rand() * 34).toFixed(1)}px`,
      top: `${(rand() * 92).toFixed(1)}%`,
      width: `${size.toFixed(1)}px`,
      height: `${(size * 1.18).toFixed(1)}px`,
      "--t": `${(8 + rand() * 8).toFixed(1)}s`,
      "--d": `${(-rand() * 16).toFixed(1)}s`
    };
    return <span key={i} className={`bead${drip ? " drip" : ""}`} style={style} />;
  });
}

function Ripples() {
  const rand = rng(17);
  return Array.from({ length: 12 }, (_, i) => (
    <span
      key={i}
      className="ripple"
      style={{
        left: `${edgeX(rand, 20, 0.35).toFixed(1)}%`,
        bottom: `${(64 + rand() * 40).toFixed(1)}px`,
        "--t": `${(1.4 + rand() * 1.2).toFixed(2)}s`,
        "--d": `${(-rand() * 3).toFixed(2)}s`
      }}
    />
  ));
}

const ivy = { colors: IVY, stem: "#2a3d30", leaf: [10, 15], w: 0.5 };

export default function Rain() {
  return (
    <div className="env-decor rain" aria-hidden="true">
      <div className="rain-sheet">
        <Fall count={70} seed={9} className="streak-fall" duration={[0.5, 0.9]} size={[0.3, 1]} band={22} middle={0.5}>
          {() => <span className="streak" />}
        </Fall>
      </div>
      <Hang w={40} h={330} speed={8}><Vine height={330} seed={2} {...ivy} /></Hang>
      <Hang w={36} h={210} speed={6.5} delay={2}><Vine height={210} seed={7} x0={24} amp={4} {...ivy} /></Hang>
      <Hang w={40} h={260} side="r" speed={7.5} delay={1}><Vine height={260} seed={4} {...ivy} /></Hang>
      <Hang w={36} h={150} side="r" speed={6} delay={3}><Vine height={150} seed={9} x0={24} amp={3} {...ivy} /></Hang>
      <div className="puddle" />
      <Beads />
      <Ripples />
    </div>
  );
}
