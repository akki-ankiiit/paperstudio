# Platen-style 3D typewriter — brief (condensed)

A React + Vite site with a working miniature mechanical typewriter inside an iPhone mockup. It's inspired by
Platen — Paper & Ink, but has an original identity and uses no official assets.

P0 (must be excellent): the supplied 3D carriage (`public/typewriter-assets/typewriter-reference-design.glb`),
realistic PBR finishes, native text input, exact caret→striker alignment, carriage/striker motion, paper texture and
feed, ink impressions, synced mechanical audio, iPhone presentation (full-screen on mobile), reliable persistence.
P1: machine/paper/ink customization, notes "Box" (search, dividers, bookmarks, Recently Deleted), night lamp,
Secret Garden theme, TXT/PNG/PDF export, settings, backup/restore.
P2: charms, extra themes, advanced paper shader.

Rules: never replace or reshape the carriage. Typing must never wait on an animation. No backend. No fake buttons.
No fabricated test results or costs. Respect prefers-reduced-motion. Keep the app usable without WebGL or audio.

Palette: canvas #E9E2D3/#F5F0E5 · paper Original #F1EDDF, Cotton #F7F4EA, Vintage #E6D7B8, Parchment #DCCBA6,
Washi #EFEBE2, Sage #DDE3D2 · ink Carbon #302E28, Soft #454138, Sepia #72523D, Midnight #35495C, Burgundy #783C39 ·
hardware Graphite #232622, Dark steel #363A36, Brushed silver #A8ABA3, Brass #A28B60, Ceramic #E7E2D5.
