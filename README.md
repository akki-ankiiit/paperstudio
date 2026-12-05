# Paper Studio

A tactile digital typewriter for the web. Write on a sheet of paper with a working 3D carriage, realistic
typewriter ink, mechanical sound and Apple-style Liquid Glass controls. Everything stays on the device: notes live
in IndexedDB, with no accounts and no server.

On a phone the app fills the screen. On a desktop it sits inside an iPhone mockup on a blank page.

## Features

- Typewriter text with uneven ink, strike force and ink spread, in Special Elite
- A 3D carriage that follows the caret and can be dragged along the line
- Customise the machine, paper stock, ink and lamp, with a colour picker and hex field on every colour
- Night writing with a torch beam that follows the carriage
- The Box: search, dividers, bookmarks and Recently Deleted
- Export as TXT, PNG or PDF, plus backup and restore
- Mechanical audio and optional ambient soundscapes

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check and production build into dist/
npm run preview  # serve the production build
npm run lint
```

Requires Node 20 or newer.

## Project layout

```
src/
  App.jsx, main.jsx       app entry
  components/             Phone shell, Typewriter, Capsule (3D), settings, library (the Box), export
  hooks/                  dialogs, sliding pills, liquid glass, viewport, audio
  glass/                  Liquid Glass shader maths, ported for live DOM content
  store/                  zustand stores: notes, settings
  database/               Dexie (IndexedDB) wrapper
  audio/                  sound engine and profiles
  export/                 PNG, PDF and TXT rendering
  three/                  model loading, materials, decor
  styles/                 per-feature CSS (loaded in the order each component imports it)
public/
  assets/                 paper and material textures
  sounds/                 typewriter audio and licences
  typewriter-assets/      the 3D carriage used by the app
design-sources/           Blender files and previews, not shipped
scripts/                  Python tools that generate textures and process audio
tests/                    Playwright functional tests (Python)
docs/                     brief, architecture, progress notes and known issues
```

## Notes

- Edge refraction on the glass uses `backdrop-filter: url()`, which needs a Chromium browser. Other browsers keep
  the blur and rim light.
- See [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) for current limitations.

## Credits

Liquid Glass maths adapted from [iyinchao/liquid-glass-studio](https://github.com/iyinchao/liquid-glass-studio) (MIT).
Sound sources and licences are listed in `public/sounds/LICENSES.md`.
