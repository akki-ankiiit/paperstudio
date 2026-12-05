import { Fall } from "./parts";
import { Hang, Vine, Frond, BigLeaf, Bloom } from "./foliage";
import { Butterfly } from "./Garden";

const DEEP = ["#1f5a34", "#2c6b3f", "#256140", "#357a48"];
const LIANA = { colors: DEEP, stem: "#4a3b22", leaf: [12, 18], w: 0.5, gap: [18, 28], stemWidth: 1.8 };
const PALM = { colors: ["#2c6b3f", "#3a7d45", "#256140"], stem: "#5a4a2a", stemWidth: 2.2, tilt: 56, w: 0.11, lmin: 6, belly: true };

const hibiscus = (x, y, i) => i % 4 === 0 && <Bloom x={x + 6} y={y + 5} r={6} color="#e0523f" eye="#f2c14e" turn={i * 40} />;

function Undergrowth() {
  return (
    <>
      <BigLeaf x={-6} y={300} angle={-62} len={170} w={0.3} color="#2c6b3f" />
      <BigLeaf x={-4} y={300} angle={-88} len={200} w={0.22} color="#357a48" />
      <BigLeaf x={0} y={300} angle={-40} len={110} w={0.32} color="#1f5a34" />
      <BigLeaf x={6} y={300} angle={-75} len={140} w={0.26} color="#3f8a4f" />
    </>
  );
}

export default function Jungle() {
  return (
    <div className="env-decor jungle" aria-hidden="true">
      <Hang w={140} h={240} speed={8.5} delay={1}>
        <Frond p0={[-8, -6]} p1={[96, -2]} p2={[136, 70]} pairs={18} lmax={24} {...PALM} />
      </Hang>
      <Hang w={50} h={420} speed={7}><Vine height={420} seed={3} bloom={hibiscus} {...LIANA} /></Hang>
      <Hang w={46} h={260} speed={9} delay={3}><Vine height={260} seed={8} x0={30} amp={4} {...LIANA} /></Hang>
      <Hang w={130} h={220} side="r" speed={9} delay={2}>
        <Frond p0={[-8, -6]} p1={[90, -2]} p2={[126, 64]} pairs={16} lmax={22} {...PALM} />
      </Hang>
      <Hang w={50} h={340} side="r" speed={7.5} delay={1}><Vine height={340} seed={5} bloom={hibiscus} {...LIANA} /></Hang>
      <Hang w={120} h={300} anchor="bottom" speed={8}><Undergrowth /></Hang>
      <Hang w={120} h={300} anchor="bottom" side="r" speed={9} delay={4}><Undergrowth /></Hang>
      <Butterfly className="bf-a" wing="#3a7fd0" edge="#163a66" />
      <Butterfly className="bf-b" wing="#f2a03a" edge="#6b3a10" />
      <Fall count={8} seed={61} className="leaf-fall" duration={[12, 18]} sway={[16, 30]} spin={100} size={[1.1, 1.5]} band={16} middle={0.2}>
        {i => (
          <svg viewBox="0 0 20 20">
            <path d="M2 10 Q10 3 18 10 Q10 17 2 10 Z" fill={DEEP[i % DEEP.length]} />
          </svg>
        )}
      </Fall>
    </div>
  );
}
