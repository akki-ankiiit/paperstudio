import { themeEntry } from "./index";

const flower = (x, y, r, fill) => (
  <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
    {[0, 72, 144, 216, 288].map(a => (
      <ellipse key={a} cy={-r * 0.6} rx={r * 0.48} ry={r * 0.62} fill={fill} transform={`rotate(${a})`} />
    ))}
  </g>
);

const SCENES = {
  garden: (
    <>
      <path d="M0 36 Q6 20 14 18 Q10 28 12 36 Z" fill="#5d6b3e" />
      <path d="M60 36 Q54 22 46 20 Q50 28 48 36 Z" fill="#7a8650" />
      <path d="M0 0 Q10 6 12 16 Q4 12 0 8 Z" fill="#4e6b45" />
      <circle cx="16" cy="31" r="2" fill="#d9b8b5" />
    </>
  ),
  rain: (
    <g stroke="#9fb3c6" strokeWidth=".7" strokeLinecap="round" opacity=".85">
      {[[3, 4], [9, 15], [15, 6], [22, 20], [30, 9], [37, 18], [44, 5], [51, 14], [56, 24], [6, 25], [26, 28], [47, 27]].map(([x, y]) => (
        <path key={`${x}${y}`} d={`M${x} ${y} l-1.2 5`} />
      ))}
      <circle cx="5" cy="17" r="1.3" fill="#c9d6e2" stroke="none" />
      <circle cx="55" cy="10" r="1.1" fill="#c9d6e2" stroke="none" />
    </g>
  ),
  autumn: (
    <>
      <path d="M62 -2 Q52 8 46 18" stroke="#5b3a24" strokeWidth="1" fill="none" />
      <circle cx="52" cy="8" r="2.4" fill="#c4622d" />
      <circle cx="48" cy="14" r="2.2" fill="#e0b04a" />
      <circle cx="12" cy="14" r="1.6" fill="#d98f2b" />
      <circle cx="32" cy="22" r="1.4" fill="#a8442a" />
      <path d="M0 36 Q4 28 10 30 Q16 28 18 36 Z" fill="#b8752f" />
      <path d="M60 36 Q56 27 50 30 Q44 29 42 36 Z" fill="#c4622d" />
    </>
  ),
  snow: (
    <>
      {[[5, 6], [14, 14], [22, 4], [33, 11], [41, 19], [50, 7], [56, 16], [9, 24], [28, 26], [46, 27]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="1.1" fill="#fff" stroke="#9fb2c4" strokeWidth=".3" />
      ))}
      <path d="M-1 37 L-1 28 Q8 26 16 32 Q30 35 44 32 Q52 26 61 28 L61 37 Z" fill="#fbfdff" stroke="#c6d3e0" strokeWidth=".5" />
    </>
  ),
  seaside: (
    <>
      <path d="M0 29 Q7.5 26 15 29 T30 29 T45 29 T60 29 V36 H0 Z" fill="#8cbcbf" />
      <path d="M0 32 Q7.5 29.5 15 32 T30 32 T45 32 T60 32 V36 H0 Z" fill="#3f7f8c" />
      <path d="M0 32 Q7.5 29.5 15 32 T30 32 T45 32 T60 32" fill="none" stroke="#fff" strokeWidth=".6" />
      <path d="M38 12 Q40 9.5 42 11.5 Q44 9.5 46 12" fill="none" stroke="#4a5560" strokeWidth=".7" strokeLinecap="round" />
    </>
  ),
  meadow: (
    <>
      <g fill="#6f8a4a">
        <path d="M2 36 Q3 26 1 18 Q5 26 5 36 Z" />
        <path d="M6 36 Q8 28 10 22 Q9 30 9 36 Z" fill="#5d7a3e" />
        <path d="M58 36 Q57 26 59 17 Q55 26 55 36 Z" />
        <path d="M53 36 Q52 29 50 23 Q51 30 50.5 36 Z" fill="#86a05a" />
      </g>
      {[[12, 14], [48, 10], [30, 20], [8, 8], [54, 22]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="1.2" fill="#ece46a" style={{ filter: "drop-shadow(0 0 1.5px #f3ec7a)" }} />
      ))}
    </>
  ),
  sakura: (
    <>
      <path d="M62 1 Q48 3 36 9" stroke="#4a3430" strokeWidth="1.2" fill="none" />
      {flower(52, 4, 2.2, "#f4c6cf")}
      {flower(44, 7, 2, "#eeb0be")}
      {flower(38, 10, 1.8, "#f9dde2")}
      <ellipse cx="14" cy="18" rx="1" ry="1.5" fill="#f4c6cf" transform="rotate(30 14 18)" />
      <ellipse cx="26" cy="27" rx="1" ry="1.5" fill="#eeb0be" transform="rotate(-20 26 27)" />
      <ellipse cx="50" cy="30" rx="1" ry="1.5" fill="#f9dde2" />
    </>
  ),
  bamboo: (
    <>
      <rect x="0" y="0" width="4" height="36" fill="#7d9a4f" />
      <rect x="5" y="0" width="2.6" height="36" fill="#a9bf84" />
      <rect x="56" y="0" width="4" height="36" fill="#7d9a4f" />
      <rect x="52.4" y="0" width="2.6" height="36" fill="#a9bf84" />
      <g fill="#5f7a38">
        {[8, 20, 31].map(y => <rect key={y} x="-.3" y={y} width="4.6" height="1" />)}
        {[5, 17, 28].map(y => <rect key={y} x="55.7" y={y} width="4.6" height="1" />)}
      </g>
      <path d="M4 20 Q8 19 12 21 Q8 22 4 20 Z M56 17 Q52 16 48 18 Q52 19 56 17 Z" fill="#6f9a46" />
    </>
  ),
  jungle: (
    <>
      <path d="M0 0 Q14 2 20 10 Q10 6 0 6 Z" fill="#2c6b3f" />
      <path d="M60 0 Q46 2 40 10 Q50 6 60 6 Z" fill="#357a48" />
      <path d="M3 0 Q6 14 2 28" stroke="#4a3b22" strokeWidth=".8" fill="none" />
      <ellipse cx="6" cy="12" rx="3" ry="1.4" fill="#1f5a34" transform="rotate(40 6 12)" />
      <ellipse cx="2" cy="20" rx="3" ry="1.4" fill="#2c6b3f" transform="rotate(-30 2 20)" />
      <circle cx="7" cy="16" r="1.6" fill="#e0523f" />
      <path d="M-2 36 Q4 20 14 14 Q8 26 6 36 Z" fill="#357a48" />
      <path d="M62 36 Q56 22 46 16 Q52 28 54 36 Z" fill="#2c6b3f" />
    </>
  ),
  wisteria: (
    <>
      <path d="M-2 2 Q14 6 26 2 M62 2 Q48 6 36 2" stroke="#6b5a3e" strokeWidth="1" fill="none" />
      {[[3, 16, "#9b7fc4"], [8, 12, "#b49ad6"], [13, 9, "#7e5fb0"], [19, 6, "#cdb8e8"], [57, 15, "#9b7fc4"], [52, 11, "#b49ad6"], [46, 8, "#7e5fb0"], [41, 5, "#cdb8e8"]].map(([x, len, c]) => (
        <path key={x} d={`M${x - 1.6} 3 L${x + 1.6} 3 L${x} ${3 + len} Z`} fill={c} />
      ))}
    </>
  ),
  ferns: (
    <g fill="#4e7d45">
      <path d="M0 0 Q10 8 6 30 Q2 14 0 6 Z" />
      <path d="M60 0 Q50 8 54 26 Q58 14 60 6 Z" fill="#3f6b3a" />
      <path d="M0 36 Q4 22 16 18 Q8 26 6 36 Z" fill="#5a8a4f" />
      <path d="M60 36 Q56 24 44 20 Q52 28 54 36 Z" />
      <path d="M-1 37 Q30 31 61 37 Z" fill="#5d6b3e" />
    </g>
  )
};

export default function ThemeMini({ theme }) {
  const { className } = themeEntry(theme);
  const scene = SCENES[theme];
  return (
    <span className={`theme-mini ${className}`} aria-hidden="true">
      <span className="theme-mini-paper" />
      {scene && (
        <svg viewBox="0 0 60 36" className="theme-mini-leaves">
          {scene}
        </svg>
      )}
    </span>
  );
}
