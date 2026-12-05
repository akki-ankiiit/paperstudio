const NS = "http://www.w3.org/2000/svg";

function svgProps(size, title) {
  return {
    xmlns: NS,
    viewBox: "0 0 32 72",
    width: size * (32 / 72),
    height: size,
    role: title ? "img" : undefined,
    "aria-label": title,
    "aria-hidden": title ? undefined : true,
    focusable: "false"
  };
}

const STEM = "#6f7f55";
const STEM_DARK = "#566444";

function Daisy() {
  const petals = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <>
      <path d="M16 26 C15 40 17 54 15 70" fill="none" stroke={STEM} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M16.2 52 C21 49 25 50 27 46 C23 44 19 46 16.2 52Z" fill={STEM_DARK} opacity=".9" />
      <g transform="translate(16 15)">
        {petals.map(a => (
          <ellipse key={a} cx="0" cy="-7.4" rx="2.5" ry="6" fill="#fbf8ee" stroke="#cdc5aa" strokeWidth=".5" transform={`rotate(${a})`} />
        ))}
        <circle r="3.6" fill="#d9a93a" />
        <circle r="3.6" fill="none" stroke="#9c7420" strokeWidth=".6" />
      </g>
    </>
  );
}

function Lavender() {
  const buds = [
    [16, 6, 0], [13.4, 11, -22], [18.6, 12, 22], [13.6, 18, -22], [18.4, 19, 22],
    [13.8, 25, -22], [18.2, 26, 22], [14.4, 32, -20], [17.6, 33, 20], [16, 15, 0], [16, 23, 0], [16, 30, 0]
  ];
  return (
    <>
      <path d="M16 8 C16 30 15.4 52 16.6 70" fill="none" stroke={STEM} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M16.2 54 C11 52 8 54 6 50 C10 48 14 49 16.2 54Z" fill={STEM_DARK} opacity=".85" />
      {buds.map(([x, y, a], i) => (
        <ellipse key={i} cx={x} cy={y} rx="2.3" ry="3.4" fill={i % 2 ? "#8c78b8" : "#7a66a8"} transform={`rotate(${a} ${x} ${y})`} />
      ))}
    </>
  );
}

function Fern() {
  const pairs = Array.from({ length: 9 }, (_, i) => i);
  return (
    <>
      <path d="M16 4 C17 24 15 48 16.4 70" fill="none" stroke={STEM_DARK} strokeWidth="1.3" strokeLinecap="round" />
      {pairs.map(i => {
        const y = 10 + i * 5.6;
        const len = 11 - i * 0.7;
        return (
          <g key={i}>
            <ellipse cx={16 - len / 2 - 0.6} cy={y} rx={len / 2} ry="1.7" fill={STEM} transform={`rotate(-24 ${16 - 0.6} ${y})`} />
            <ellipse cx={16 + len / 2 + 0.6} cy={y} rx={len / 2} ry="1.7" fill={STEM} transform={`rotate(24 ${16 + 0.6} ${y})`} />
          </g>
        );
      })}
    </>
  );
}

function ForgetMeNot() {
  const flower = (x, y, s = 1) => (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map(a => (
        <circle key={a} cx="0" cy="-3.6" r="2.6" fill="#8fb3dc" stroke="#6d93c2" strokeWidth=".4" transform={`rotate(${a})`} />
      ))}
      <circle r="1.5" fill="#f1d36a" />
    </g>
  );
  return (
    <>
      <path d="M16 70 C16 56 15 44 15 32 C15 24 12 20 10 16" fill="none" stroke={STEM} strokeWidth="1.4" strokeLinecap="round" />
      <path d="M15 32 C17 26 21 22 24 14" fill="none" stroke={STEM} strokeWidth="1.2" strokeLinecap="round" />
      <path d="M15.2 44 C20 42 23 43 25 39 C21 37 17.6 39 15.2 44Z" fill={STEM_DARK} opacity=".85" />
      <path d="M15.4 54 C11 52 8 53 6 49 C10 48 13 49 15.4 54Z" fill={STEM_DARK} opacity=".85" />
      {flower(10, 12, 1)}
      {flower(24, 10, 0.9)}
      {flower(15, 25, 0.85)}
      {flower(22, 22, 0.75)}
    </>
  );
}

export const BOOKMARKS = {
  daisy: { label: "Pressed daisy", Art: Daisy },
  lavender: { label: "Lavender sprig", Art: Lavender },
  fern: { label: "Fern frond", Art: Fern },
  forgetmenot: { label: "Forget-me-not", Art: ForgetMeNot }
};

export const BOOKMARK_KEYS = Object.keys(BOOKMARKS);

export function Bookmark({ name, size = 56, title, className }) {
  const entry = BOOKMARKS[name];
  if (!entry) return null;
  const { Art } = entry;
  return (
    <svg {...svgProps(size, title)} className={className}>
      <Art />
    </svg>
  );
}
