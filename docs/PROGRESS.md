# Progress
- [x] M1 Audit (Haiku). Reusable: Capsule 3D engine (GLB, rail stretch, strike, drag, margins), audio engine
      plus 57 CC0/synth sounds, SoundSettings, iPhone shell, paper/ink layers. Unused: App.tsx, main.tsx, App.css, src/assets.
- [ ] M2 Website hero + iPhone (Sonnet)
- [ ] M3 PBR finishes + textures (Opus code, Haiku textures)
- [ ] M4 Writing engine hardening (Opus)
- [x] M5 Sound (already present; sync wiring only)
- [ ] M6 Customization, themes, night lamp (Sonnet)
- [ ] M7 Notes Box, persistence, export (Sonnet)
- [ ] M8 Tests and review (Haiku/Sonnet, then an Opus review)

## Update (Opus, M3/M4)
- [x] M3 textures: `scripts/generate_material_textures.py`, `generate_paper_textures.py`, `validate_textures.py` (Haiku). Outputs are in `public/assets/textures/{materials,paper}`. All seam scores ≤1.3.
- [x] M3 finishes: `src/three/materials/finishes.js` provides 8 shell finishes (ceramic, enamel, graphite, terracotta, jade, walnut, steel, brass), 4 rails and 12 colours. Triplanar object-space detail with density-aware fade (no aliasing at about 52px).
- [x] `src/three/model.js` (shared GLB load, rail stretch, contact shadows, lamp anchor) and `src/three/preview.js` (cached thumbnails).
- [x] Capsule: key/fill/rim lights, lamp PointLight, `--lamp-x/y` vars, `machine` and `lamp` props.
- [x] `src/store/settings.js` (Zustand persist; migrates legacy keys) and `resolveLook()`.
- [x] `src/database/db.js` (Dexie, backup/import with merge) and `src/store/notes.js` (debounced autosave, flush, trash/restore/purge, dividers).
- [x] Typewriter: grapheme-safe ink (emoji/accents), IME strikes once per commit, deterministic hashed pressure, ribbon density/distress/bleed, settings-driven metrics through CSS vars (fixed the hardcoded 19/33px), dir=auto, 3000 limit, wheel review scroll, curvature shading, lamp mask, new paper textures.

## Update (Sonnet A)
- [x] App wiring: `src/App.jsx` uses `useNotes` (init once, active body, `setBody`); settings come from `useSettings`. `src/hooks/useVisualViewport.js` writes `--app-height`; the mobile rules in `index.css` use it.
- [x] Website: editorial two-column hero (>1024), stacked centred tablet (801–1024), full-screen app on mobile. Styles are in `src/styles/site.css` (specificity `.website …` so they sit above `index.css`).
- [x] Phone header: note title via `titleOf`, grapheme counter `n / limit`, honest save indicator (Saving… / Saved / Not saved / nothing when idle), "Open the box" button. The Customize panel now reads and writes `useSettings`. A paper-load animation plus `paperLoad` sound plays when you open or create a sheet (wrapper in `Phone.jsx`).
- [x] The Box: `src/components/library/{Box,NoteSlip,DividerTabs,DataSection,Confirm,Bookmarks,preview}.jsx(js)`, `src/styles/library.css`. It has search (accent- and case-insensitive), month groups, Recent/Oldest/Title sort, dividers (create, rename, delete), a per-slip menu (open, rename, duplicate, move, bookmark, delete), 4 SVG flower bookmarks, Recently Deleted (restore, delete forever with confirm), and Back up / Restore (merge only).
- [x] Keepsake export: `src/components/export/Keepsake.jsx`, `src/export/{renderPaper,pdf,names}.js`. TXT, PNG, PDF; A4 or portrait image (1080×1350); optional bookmark; 3× canvas with fibre and tooth textures and per-glyph opacity.
- [x] `src/hooks/useDialog.js`: focus trap, Escape (topmost dialog only), focus return.
- Verified with Playwright (Python) at 1440×900 and 390×844: 43/43 checks passed, no page errors. `npm run build` and `npx oxlint src` (warnings only) pass.

## Update (Sonnet B)
- [x] Settings sheet: `src/components/settings/{SettingsSheet,MachineStudio,tabs,controls}.jsx`, `haptics.js`, `src/styles/settings.css`. An accessible dialog (role=dialog, aria-modal, `useDialog` focus trap, Escape, focus return to the opener) with Machine, Paper, Ink, Ambience and Sound tabs (tablist semantics, arrow keys). Controls (RadioGroup/Segmented/SwatchRow/Slider/Toggle/Row) write straight to the store setters. The Machine tab is the ivory studio: a live preview that crossfades over 200ms, 8 finish tiles and 4 rail tiles with lazy cached thumbnails, 12 colours (aria-disabled when the finish is not paintable). Ink has a live specimen; Ambience shows lamp controls only at night; Sound reuses `SoundSettings` and adds Haptics where `vibrate` exists.
- [x] Phone toolbar is now Quick (collapsed by default; expands to Paper, Ink, Machine, Lamp, Sound, Export), the save indicator and the mute toggle. The text-size buttons moved to Paper.
- [x] Themes: `src/components/environments/{index.js,Garden.jsx,useEnvironment.js}` plus `src/styles/environments.css`. The registry maps theme to `{className, Decor}`. The phone screen gets `theme-*`, `night`, `motion-off` and `is-paused` (page hidden) classes. Wallpaper, orbs and header read CSS variables. Secret Garden is all inline SVG (moss, ferns, vines, 5-petal flowers, leaves, 2 butterflies) at z-index 3, under the lamp mask (4). Animations stop with ambient motion off, with reduced motion, and when the page is hidden.
- [x] Night: wallpaper-only `brightness(.55)` with a 400ms transition, and the garden dims too.
- `useDialog` now only traps focus among tabbable elements (tabindex >= 0), which roving radios need.
- Verified (Playwright, Python, 390×844, SwiftShader): Machine, Paper, Ink, Ambience and Sound flows, the dialog, Escape and focus return, the ink/textarea metrics contract (font-size, line-height, family, width and left offset are equal and follow the settings), garden and night classes, animation stop when ambient motion is off or the page is hidden, and persistence after reload. The machine tab screenshot, the garden screenshot and the night screenshot were checked by eye. The shared machine was heavily loaded, and the full script stalled several times on actionability waits. No single run covered every step after the final edit; see KNOWN_ISSUES.

## Update (M8: tests and Opus review)
- [x] WebGL fallback: Capsule catches the renderer failure and writing continues (verified with GPU/WebGL disabled).
- [x] Haiku functional suite `tests/functional.spec.py`: 17/17 pass, 0 page errors (see tests/RESULTS.md).
- [x] Opus visual review of 7 screens (desktop hero, writing, garden, night, machine studio, box, mobile). Fixed: the paper overlay was too heavy (greyed the stock).
