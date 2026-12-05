// Asset manifest. Every entry resolves to
//   <BASE>/<folder>/<name>.webm  (Opus, preferred)  or  .wav (fallback)

const pad = n => String(n).padStart(2, "0");
const series = (prefix, count) =>
  Array.from({ length: count }, (_, i) => `${prefix}-${pad(i + 1)}`);

export const BASE_PATH = `${import.meta.env.BASE_URL}sounds/typewriter`;

export const manifest = {
  key: { folder: "keys", files: series("key", 16) },
  hammer: { folder: "hammer", files: series("hammer", 6) },
  release: { folder: "release", files: series("release", 4) },
  space: { folder: "space", files: series("space", 4) },
  backspace: { folder: "backspace", files: series("backspace", 4) },
  rail: { folder: "rail", files: series("rail", 4) },
  carriage: { folder: "carriage", files: series("carriage", 3) },
  scroll: { folder: "paper", files: series("scroll", 3) },
  paperLoad: { folder: "paper", files: series("load", 2) },
  paperRelease: { folder: "paper", files: series("release", 2) },
  bellSoft: { folder: "bell", files: ["bell-soft"] },
  bellNormal: { folder: "bell", files: ["bell-normal"] },
  ui: { folder: "interface", files: series("ui", 4) },
  capsule: { folder: "interface", files: series("capsule", 3) }
};

// which mixer channel each sound plays on
export const channelOf = {
  key: "keys",
  hammer: "keys",
  release: "keys",
  space: "keys",
  backspace: "keys",
  rail: "keys",
  carriage: "carriage",
  scroll: "paper",
  paperLoad: "paper",
  paperRelease: "paper",
  bellSoft: "bell",
  bellNormal: "bell",
  ui: "ui",
  capsule: "ui"
};
