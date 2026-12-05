import { rng } from "./random";
import { Hang, Frond } from "./foliage";
import { Moss } from "./Garden";

const FERN = ["#3f6b3a", "#4e7d45", "#5a8a4f", "#365f33"];
const fern = { colors: FERN, stem: "#35502f", stemWidth: 1.5, tilt: 58, w: 0.3 };

function Dew() {
  const rand = rng(29);
  return Array.from({ length: 18 }, (_, i) => {
    const size = 4 + rand() * 5;
    return (
      <span
        key={i}
        className="bead dew"
        style={{
          [i % 2 ? "right" : "left"]: `${(4 + rand() * 40).toFixed(1)}px`,
          top: `${(10 + rand() * 75).toFixed(1)}%`,
          width: `${size.toFixed(1)}px`,
          height: `${(size * 1.15).toFixed(1)}px`
        }}
      />
    );
  });
}

export default function Ferns() {
  return (
    <div className="env-decor ferns" aria-hidden="true">
      <div className="sunbeam" />
      <Hang w={110} h={340} speed={7}>
        <Frond p0={[-6, -6]} p1={[56, 80]} p2={[22, 330]} pairs={26} lmax={22} {...fern} />
        <Frond p0={[-6, -6]} p1={[90, 20]} p2={[100, 170]} pairs={18} lmax={18} {...fern} />
      </Hang>
      <Hang w={100} h={270} side="r" speed={8} delay={3}>
        <Frond p0={[-6, -6]} p1={[50, 70]} p2={[20, 260]} pairs={22} lmax={20} {...fern} />
        <Frond p0={[-6, -6]} p1={[84, 16]} p2={[92, 140]} pairs={15} lmax={16} {...fern} />
      </Hang>
      <Hang w={110} h={300} anchor="bottom" speed={7.5} delay={1}>
        <Frond p0={[4, 304]} p1={[10, 140]} p2={[92, 70]} pairs={20} lmax={20} {...fern} />
        <Frond p0={[2, 304]} p1={[-4, 160]} p2={[40, 10]} pairs={22} lmax={18} {...fern} />
      </Hang>
      <Hang w={100} h={250} anchor="bottom" side="r" speed={8.5} delay={2}>
        <Frond p0={[4, 254]} p1={[8, 120]} p2={[84, 60]} pairs={18} lmax={18} {...fern} />
        <Frond p0={[2, 254]} p1={[-4, 130]} p2={[34, 10]} pairs={18} lmax={16} {...fern} />
      </Hang>
      <div className="fern-moss"><Moss /></div>
      <Dew />
    </div>
  );
}
