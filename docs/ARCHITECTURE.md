# Architecture (decided by Opus; read before editing)

Run: `npm run dev` · build: `npm run build`. The real entry is `index.html` → `src/main.jsx` → `src/App.jsx` (JS/JSX;
the `.tsx` template files are unused).

## Decisions
1. **No React Three Fiber migration.** `src/components/Capsule.jsx` is a working, tuned imperative Three.js
   engine with one canvas and demand rendering (a rAF loop that runs only while something moves). Keep it and extend it.
   R3F/Drei would cost a rewrite for no visual gain. Shared GLB loading lives in `src/three/model.js`.
2. **The carriage has no UVs** (POSITION + NORMAL only). Finishes use **object-space triplanar detail maps** that
   are patched into MeshPhysicalMaterial via onBeforeCompile (`src/three/materials/finishes.js`). Each detail map
   is a seamless RGB PNG: R = height (bump, through derivative normal perturbation), G = roughness variation,
   B = colour/patina/grain variation. The geometry is never modified.
   Mesh → logical groups: `Ivory capsule | seamless rounded shell` = Shell; `Lever | *` (except socket) = Striker
   (animated); `Lever | recessed black socket` = fixed; `Indicator *` = decorative details; `Rail | thick continuous
   graphite pipe` = RailBody (stretched in X); `Rail | broad black end collar ±1` = Left/RightEnd (translated).
   The model has no animation clips, screws, lamp anchor or charm anchor. The lamp anchor is computed as the
   carriage's top-centre.
3. **Caret mapping.** The visible ink layer (`.ink-layer`) is a DOM mirror of the textarea: same font, size,
   line-height, width and wrapping. A zero-width `.caret-marker` span is inserted at the caret, and its
   getBoundingClientRect is the ground truth (no char-count × width maths). Capsule reads it every frame while
   active, converts px → world using `worldPerPx`, and clamps the carriage body between the rail end collars.
   The textarea and ink layer must share every metric, through the CSS vars `--type-size`, `--type-leading`,
   `--paper-margin` and `--type-face`.
4. **Strike timeline** (Capsule `strikeCurve`): wind-up 24 ms → thrust to contact at 64 ms → rebound by 170 ms.
   The carriage holds on the struck glyph until contact, then advances (spring). Ink `.fresh` reveals at about 20–30%
   of a 0.3 s animation, which is about contact. Audio fires after `CONTACT_DELAY` (62 ms). Rapid typing re-targets;
   it never queues.
5. **Audio:** `src/audio/TypewriterAudioEngine.js` is a singleton with predecoded buffers, shuffle bags,
   channels and profiles. Sounds come from CC0 Olivetti Lettera 22 recordings plus synthesised layers (see
   public/sounds/LICENSES.md). Reuse it; do not rebuild it.
6. **State:** `src/store/settings.js` (Zustand + persist, key `platen-settings-v1`) holds machine, paper, ink,
   ambience and lamp. Notes live in `src/database/db.js` (Dexie: notes, dividers), and `src/store/notes.js` handles
   debounced autosave (400 ms) and flushes on pagehide/visibilitychange. Save status is only "Saved" once the write resolves.
7. **Night lamp:** a THREE.PointLight that follows the carriage, plus a DOM `.lamp-mask` radial gradient driven by
   CSS vars `--lamp-x`/`--lamp-y` that Capsule writes on `.writing-viewport` each active frame. It is not a global filter.
8. **Previews:** `src/three/preview.js` renders cached carriage thumbnails (dataURL) with one shared
   offscreen renderer. This is used by the customization studio, so there are no extra continuous canvases.
9. **Export:** a Canvas 2D renderer at 3× density (paper colour, grain, ink, typeface, margins). PDF uses a
   minimal in-house writer with one JPEG per page and A4 pagination (no dependency).
