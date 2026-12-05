import Garden from "./Garden.jsx";
import Rain from "./Rain.jsx";
import Autumn from "./Autumn.jsx";
import Snow from "./Snow.jsx";
import Seaside from "./Seaside.jsx";
import Meadow from "./Meadow.jsx";
import Sakura from "./Sakura.jsx";
import Bamboo from "./Bamboo.jsx";
import Jungle from "./Jungle.jsx";
import Wisteria from "./Wisteria.jsx";
import Ferns from "./Ferns.jsx";

/** theme id -> { className on the phone screen, optional decorative layer, soundscape for "Match scene" } */
export const THEME_REGISTRY = {
  studio: { className: "theme-studio", Decor: null, sound: "rain" },
  garden: { className: "theme-garden", Decor: Garden, sound: "forest" },
  parchment: { className: "theme-parchment", Decor: null, sound: "fire" },
  midnight: { className: "theme-midnight", Decor: null, sound: "crickets" },
  rain: { className: "theme-rain", Decor: Rain, sound: "rain" },
  autumn: { className: "theme-autumn", Decor: Autumn, sound: "wind" },
  snow: { className: "theme-snow", Decor: Snow, sound: "fire" },
  seaside: { className: "theme-seaside", Decor: Seaside, sound: "ocean" },
  meadow: { className: "theme-meadow", Decor: Meadow, sound: "crickets" },
  sakura: { className: "theme-sakura", Decor: Sakura, sound: "stream" },
  bamboo: { className: "theme-bamboo", Decor: Bamboo, sound: "stream" },
  jungle: { className: "theme-jungle", Decor: Jungle, sound: "forest" },
  wisteria: { className: "theme-wisteria", Decor: Wisteria, sound: "forest" },
  ferns: { className: "theme-ferns", Decor: Ferns, sound: "stream" }
};

export const themeEntry = theme => THEME_REGISTRY[theme] ?? THEME_REGISTRY.studio;
