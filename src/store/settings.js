import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export const PAPERS = {
  original: { label: "Original", color: "#f1eddf" },
  cotton: { label: "Cotton", color: "#f7f4ea" },
  vintage: { label: "Vintage", color: "#e6d7b8" },
  parchment: { label: "Parchment", color: "#dccba6" },
  washi: { label: "Washi", color: "#efebe2" },
  sage: { label: "Sage", color: "#dde3d2" }
};

export const INKS = {
  carbon: { label: "Carbon black", color: "#302e28" },
  soft: { label: "Soft black", color: "#454138" },
  sepia: { label: "Sepia", color: "#72523d" },
  midnight: { label: "Midnight blue", color: "#35495c" },
  burgundy: { label: "Burgundy", color: "#783c39" }
};

export const RIBBONS = {
  fresh: { label: "Fresh", density: 1, distress: 0.25, bleed: 1.15 },
  seasoned: { label: "Seasoned", density: 0.9, distress: 0.5, bleed: 1 },
  worn: { label: "Worn", density: 0.74, distress: 0.85, bleed: 0.8 },
  clean: { label: "Clean", density: 1, distress: 0, bleed: 0.6 }
};

export const TYPEFACES = {
  "special-elite": { label: "Special Elite", family: "'Special Elite', 'Courier New', monospace" },
  "hindi-typewriter": { label: "Hindi Typewriter", family: "'Special Elite', 'Noto Sans Devanagari', 'Courier New', monospace" },
  american: { label: "American", family: "'American Typewriter', 'Special Elite', monospace" }
};

export const THEMES = {
  studio: { label: "Original Studio" },
  garden: { label: "Secret Garden" },
  parchment: { label: "Vintage Parchment" },
  midnight: { label: "Midnight Writer" },
  rain: { label: "Rainy Window" },
  autumn: { label: "Autumn Woods" },
  snow: { label: "First Snow" },
  seaside: { label: "Seaside" },
  meadow: { label: "Firefly Meadow" },
  sakura: { label: "Cherry Blossom" },
  bamboo: { label: "Bamboo Grove" },
  jungle: { label: "Tropical Jungle" },
  wisteria: { label: "Wisteria Arbor" },
  ferns: { label: "Fern Grotto" }
};

export const SOUNDSCAPES = {
  off: { label: "Off" },
  scene: { label: "Match scene" },
  rain: { label: "Rain" },
  ocean: { label: "Ocean" },
  forest: { label: "Birdsong" },
  stream: { label: "Stream" },
  wind: { label: "Wind" },
  fire: { label: "Fireplace" },
  crickets: { label: "Night" }
};

export const LAMP_PRESETS = {
  candlelight: { label: "Candle" },
  warm: { label: "Warm" },
  neutral: { label: "Neutral" },
  moonlight: { label: "Moonlight" }
};

const defaults = {
  machine: {
    finish: "ceramic",
    color: "#e7e2d5",
    rail: "steel",
    art: "filigree",
    artColor: "#c8963e",
    ribbon: "bow",
    ribbonColor: "#a3283a",
    railTies: true,
    wind: "breeze"
  },
  paper: {
    stock: "original",
    curvature: true,
    margin: 52,
    fontSize: 19,
    lineSpacing: 1.75,
    typeface: "special-elite",
    custom: null
  },
  ink: { tone: "carbon", darkness: 0.9, ribbon: "seasoned", weight: 0, custom: null },
  ambience: { theme: "studio", night: false, ambientMotion: true, soundscape: "off", soundVolume: 0.5 },
  lamp: { preset: "warm", brightness: 0.75, reach: 0.6, spread: 0.55 },
  editor: { limit: 3000 }
};

function legacy() {
  try {
    const read = key => {
      const raw = localStorage.getItem(key);
      return raw == null ? undefined : JSON.parse(raw);
    };
    const machineColor = read("paper-capsule");
    const fontSize = read("paper-font-size");
    const paperColor = read("paper-stock");
    const inkColor = read("paper-ink");

    const stock = Object.entries(PAPERS).find(([, p]) => p.color === paperColor)?.[0];
    const tone = Object.entries(INKS).find(([, i]) => i.color === inkColor)?.[0];

    return {
      machine: machineColor ? { ...defaults.machine, color: machineColor } : defaults.machine,
      paper: {
        ...defaults.paper,
        ...(fontSize ? { fontSize: Math.max(12, Math.min(30, fontSize)) } : {}),
        ...(stock ? { stock } : {})
      },
      ink: tone ? { ...defaults.ink, tone } : defaults.ink
    };
  } catch {
    return {};
  }
}

const set = section => (patch, setState) =>
  setState(state => ({ [section]: { ...state[section], ...patch } }));

export const useSettings = create(
  persist(
    (setState) => ({
      ...defaults,
      ...legacy(),
      setMachine: patch => set("machine")(patch, setState),
      setPaper: patch => set("paper")(patch, setState),
      setInk: patch => set("ink")(patch, setState),
      setAmbience: patch => set("ambience")(patch, setState),
      setLamp: patch => set("lamp")(patch, setState),
      setEditor: patch => set("editor")(patch, setState),
      reset: () => setState(defaults)
    }),
    {
      name: "platen-settings-v1",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ machine, paper, ink, ambience, lamp, editor }) =>
        ({ machine, paper, ink, ambience, lamp, editor }),
      merge: (stored, current) => {
        const out = { ...current };
        for (const key of Object.keys(defaults)) {
          out[key] = { ...current[key], ...(stored?.[key] ?? {}) };
        }
        return out;
      }
    }
  )
);

/** Derived values consumed by the writing surface and the 3D scene. */
export function resolveLook(state) {
  const ribbon = RIBBONS[state.ink.ribbon] ?? RIBBONS.seasoned;
  return {
    paperColor: state.paper.custom || (PAPERS[state.paper.stock] ?? PAPERS.original).color,
    inkColor: state.ink.custom || (INKS[state.ink.tone] ?? INKS.carbon).color,
    typeFamily: (TYPEFACES[state.paper.typeface] ?? TYPEFACES["special-elite"]).family,
    ribbon,
    lamp: { ...state.lamp, on: state.ambience.night }
  };
}
