import { createElement } from "react";
import { useSettings, resolveLook } from "../store/settings";
import { themeEntry } from "../components/environments";

export const DENSITY = 3;

/** The phone screen the app is drawn in; the Screen format captures exactly this size. */
function screenSize() {
  const rect = document.querySelector(".app-screen")?.getBoundingClientRect();
  return {
    width: Math.round(rect?.width) || 390,
    height: Math.round(rect?.height) || 844
  };
}

const PHONE_WIDTH = 430;

/**
 * Logical page sizes, rendered at DENSITY×. Type and margins scale with the page so the sheet
 * keeps the proportions it has on screen: `scale` is page width ÷ the screen width it was designed on.
 */
export const FORMATS = {
  screen: {
    label: "Screen",
    get detail() { const s = screenSize(); return `${s.width * DENSITY} × ${s.height * DENSITY}`; },
    get width() { return screenSize().width; },
    get height() { return screenSize().height; },
    scale: 1,
    text: 1,
    top: 29 + 60,
    paged: true
  },
  a4: { label: "A4", detail: "Portrait page", width: 595.28, height: 841.89, scale: 595.28 / PHONE_WIDTH, text: 595.28 / PHONE_WIDTH, paged: true },
  portrait: { label: "Portrait image", detail: "1080 × 1350", width: 360, height: 450, scale: 1, text: 1, paged: false }
};

const FIBERS = "/assets/textures/paper/paper-fibers.webp";
const TOOTH = "/assets/textures/paper/paper-tooth.webp";
const DISTRESS = "/assets/textures/paper/ink-distress.png";

const segmenter = typeof Intl !== "undefined" && Intl.Segmenter
  ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
  : null;

export const graphemes = text =>
  segmenter ? Array.from(segmenter.segment(text), s => s.segment) : [...text];

export const countGraphemes = text => (segmenter ? Array.from(segmenter.segment(text)).length : [...text].length);

function hash(a, b, c) {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Identical to the hash in Typewriter.jsx, so a letter's density matches the writing screen. */
function screenHash(n, salt) {
  let h = (n * 374761393 + salt * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function loadImage(src) {
  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function tile(ctx, image, size, width, height, alpha, mode) {
  if (!image) return;
  ctx.save();
  ctx.globalCompositeOperation = mode;
  ctx.globalAlpha = alpha;
  for (let y = 0; y < height; y += size) {
    for (let x = 0; x < width; x += size) ctx.drawImage(image, x, y, size, size);
  }
  ctx.restore();
}

/** Greedy word wrap that honours explicit newlines and breaks words longer than a line. */
export function wrapLines(ctx, text, maxWidth) {
  const lines = [];
  for (const paragraph of text.replace(/\r\n?/g, "\n").split("\n")) {
    if (!paragraph.length) { lines.push(""); continue; }
    let line = "";
    for (const token of paragraph.split(/( +)/)) {
      if (!token) continue;
      if (token[0] === " ") { line += token; continue; }
      if (ctx.measureText(line + token).width <= maxWidth) { line += token; continue; }
      if (line.trim()) lines.push(line.trimEnd());
      line = "";
      if (ctx.measureText(token).width <= maxWidth) { line = token; continue; }
      for (const g of graphemes(token)) {
        if (line && ctx.measureText(line + g).width > maxWidth) { lines.push(line); line = ""; }
        line += g;
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}

const WASH = {
  parchment: "rgba(75, 56, 39, 0.38)",
  midnight: "rgba(22, 26, 36, 0.4)"
};

/** CSS of the stylesheet that carries the scene art (environments.css). */
function sceneCss() {
  const out = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let rules;
    try { rules = Array.from(sheet.cssRules); } catch { continue; }
    if (rules.some(rule => rule.selectorText?.includes(".theme-garden"))) {
      rules.forEach(rule => out.push(rule.cssText));
    }
  }
  return out.join("\n");
}

/**
 * The scene art for the active theme (vines, rain, petals...) as an image of the sheet.
 * The same React art as the writing screen, frozen on a frame, drawn at screen scale.
 */
async function themeImage(themeId, width, height, k) {
  const { Decor, className } = themeEntry(themeId);
  if (!Decor) return null;
  try {
    const { renderToStaticMarkup } = await import("react-dom/server");
    const logicalW = width / k;
    const logicalH = height / k;

    const root = document.createElement("div");
    root.className = `app-screen ${className} is-paused`;
    root.setAttribute("style", `position:relative;overflow:hidden;width:${logicalW}px;height:${logicalH}px;`);
    const style = document.createElement("style");
    style.textContent = `${sceneCss()}\n* { animation-play-state: paused !important; }`;
    root.append(style);
    const holder = document.createElement("div");
    holder.innerHTML = renderToStaticMarkup(createElement(Decor));
    root.append(...holder.childNodes);

    const xml = new XMLSerializer().serializeToString(root);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${logicalW}" height="${logicalH}"><foreignObject width="100%" height="100%">${xml}</foreignObject></svg>`;
    return await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
  } catch {
    return null;
  }
}

/**
 * The writing screen's ink filter (#typewriter-ink in Typewriter.jsx): rough, slightly displaced
 * edges and a fine speckle that eats into the ink. `unit` is canvas pixels per screen pixel, so the
 * grain matches the screen at any export size. Where canvas filters are unsupported the ink is used as is.
 */
function roughenInk(ink, unit) {
  const probe = ink.getContext("2d");
  if (!probe || !("filter" in probe)) return ink;
  try {
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg"><filter id="ink" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
      `<feTurbulence type="fractalNoise" baseFrequency="${(0.8 / unit).toFixed(4)}" numOctaves="2" seed="7" result="edge"/>` +
      `<feDisplacementMap in="SourceGraphic" in2="edge" scale="${(1.1 * unit).toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="rough"/>` +
      `<feTurbulence type="fractalNoise" baseFrequency="${(1.1 / unit).toFixed(4)}" numOctaves="3" seed="3" result="grain"/>` +
      `<feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.2 0 0 0 -.7" result="speck"/>` +
      `<feComposite in="rough" in2="speck" operator="in"/></filter></svg>`;
    const out = document.createElement("canvas");
    out.width = ink.width;
    out.height = ink.height;
    const octx = out.getContext("2d");
    octx.filter = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}#ink")`;
    octx.drawImage(ink, 0, 0);
    return out;
  } catch {
    return ink;
  }
}

/** Night writing: the lamp's pool of light, darkening the rest of the sheet. */
function lampShade(ctx, spec, k, lamp, cx, cy) {
  const w = (230 + 330 * lamp.spread) * k;
  const h = (320 + 560 * lamp.reach) * k;
  const dark = 0.94 - 0.22 * lamp.brightness;
  const stops = [[0, 0], [0.22, 0], [0.36, 0.08], [0.5, 0.24], [0.66, 0.5], [0.82, 0.78], [1, 1]];

  ctx.save();
  ctx.translate(cx, cy - h * 0.5);
  ctx.scale(w / h, 1);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, h);
  stops.forEach(([at, amount]) => gradient.addColorStop(at, `rgba(10, 8, 5, ${(amount * dark).toFixed(3)})`));
  ctx.fillStyle = gradient;
  ctx.fillRect(-spec.width * 2, -spec.height * 2, spec.width * 4, spec.height * 4);
  ctx.restore();
}

// The carriage as drawn on the writing screen (Capsule.jsx): 84px wide, on a 150px-tall stage.
const CARRIAGE_PX = 84;
const STAGE_HEIGHT = 150;
/** Space under the last line for the rail and carriage, in screen px (scaled with the page). */
const CARRIAGE_BLOCK = 124;
/** Distance from the bottom of the last line to the middle of the rail. */
const RAIL_DROP = 58;

/** The carriage on its rail, spanning the page width, parked at x. Null where WebGL is unavailable. */
async function carriageImage(machine, width, k, x) {
  try {
    const { renderCarriageThumbnail } = await import("../three/preview");
    const url = await renderCarriageThumbnail({
      ...machine,
      view: "front",
      width,
      height: STAGE_HEIGHT * k,
      carriagePx: CARRIAGE_PX * k,
      at: x,
      dpr: DENSITY,
      fresh: true
    });
    return await loadImage(url);
  } catch {
    return null;
  }
}

/**
 * Draws a note onto canvases at 3× density.
 * Returns an array of page canvases; `pages.truncated` is the number of lines that did not fit
 * (only ever non-zero for the single-page portrait image).
 */
export async function renderPaper(note, look, { format = "a4", includeCarriage = false, settings } = {}) {
  const spec = { ...(FORMATS[format] ?? FORMATS.screen) };
  const state = settings ?? useSettings.getState();
  const resolved = look ?? resolveLook(state);
  const { fontSize, lineSpacing, margin } = state.paper;

  const k = spec.scale;
  const size = fontSize * spec.text;
  const lineHeight = Math.round(size * lineSpacing);
  const side = Math.max(margin * k, 24);
  const top = spec.top ?? Math.max(29 * k, 36);
  const bottom = Math.max(26 * k, 30);
  const maxWidth = spec.width - side * 2;
  const carriageRoom = includeCarriage ? CARRIAGE_BLOCK * k : 0;
  const perPage = Math.max(1, Math.floor((spec.height - top - bottom - carriageRoom) / lineHeight));

  const font = `${size}px ${resolved.typeFamily}`;
  try { await document.fonts.load(font, note.body.slice(0, 200) || "A"); } catch { /* fall back to system face */ }
  await document.fonts.ready;

  const [fibers, tooth, distressTexture] = await Promise.all([
    loadImage(FIBERS),
    loadImage(TOOTH),
    loadImage(DISTRESS)
  ]);

  const ribbon = resolved.ribbon;
  const darkness = state.ink.darkness;
  // The writing screen drops the roughness filter and the ink halo on phones; the page follows suit.
  // Read the live ink layer so the page is drawn the way the screen draws it right now.
  const liveLayer = document.querySelector(".ink-layer");
  const liveChar = liveLayer?.querySelector(".ink-character");
  const layerStyle = liveLayer && getComputedStyle(liveLayer);
  const flat = layerStyle
    ? layerStyle.filter === "none"
    : Boolean(window.matchMedia?.("(pointer: coarse), (max-width: 800px)").matches);
  const blend = layerStyle?.mixBlendMode === "normal" ? "source-over" : "multiply";
  const shadow = liveChar ? getComputedStyle(liveChar).textShadow : "none";
  const offsets = (shadow.match(/(-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px/) || []).slice(1).map(Number);
  const [shadowX, shadowY] = offsets.length ? offsets : [0.2, 0.25];
  const haloOn = shadow !== "none";
  // Letter weight: the screen outlines every letter with a stroke that grows with the Ink > Weight slider.
  const strokeCss = layerStyle ? parseFloat(layerStyle.webkitTextStrokeWidth) : NaN;
  const strokeWidth = Number.isFinite(strokeCss) ? strokeCss : (0.4 + (state.ink.weight ?? 0)) * 0.75;
  const themeId = state.ambience.theme;
  const night = state.ambience.night;
  const scene = await themeImage(themeId, spec.width, spec.height, k);

  const measure = document.createElement("canvas").getContext("2d");
  measure.font = font;
  measure.letterSpacing = `${0.05 * spec.text}px`;
  const fm = measure.measureText("Hg");
  // Where CSS puts the baseline inside a line box: half-leading above the font's ascent.
  const baselineIn = ((lineHeight - (fm.fontBoundingBoxAscent + fm.fontBoundingBoxDescent)) / 2) + fm.fontBoundingBoxAscent;
  const lines = wrapLines(measure, note.body, maxWidth);

  // UTF-16 offset where each line starts in the note: the screen seeds every letter's ink from it.
  const body = note.body.replace(/\r\n?/g, "\n");
  const lineStart = [];
  let cursor = 0;
  lines.forEach(line => {
    if (!line) {
      lineStart.push(cursor);
      const nl = body.indexOf("\n", cursor);
      cursor = nl === -1 ? cursor : nl + 1;
      return;
    }
    const at = body.indexOf(line, cursor);
    lineStart.push(at === -1 ? cursor : at);
    if (at !== -1) cursor = at + line.length;
  });

  const chunks = [];
  for (let i = 0; i < lines.length; i += perPage) chunks.push(lines.slice(i, i + perPage));
  if (!chunks.length) chunks.push([""]);

  const truncated = spec.paged ? 0 : Math.max(0, lines.length - perPage);
  const used = spec.paged ? chunks : chunks.slice(0, 1);

  const pages = used.map((pageLines, pageIndex) => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(spec.width * DENSITY);
    canvas.height = Math.round(spec.height * DENSITY);
    const ctx = canvas.getContext("2d");
    ctx.scale(DENSITY, DENSITY);

    ctx.fillStyle = resolved.paperColor;
    ctx.fillRect(0, 0, canvas.width / DENSITY, canvas.height / DENSITY);
    tile(ctx, fibers, 512 * k, spec.width, spec.height, 0.85, "multiply");
    tile(ctx, tooth, 256 * k, spec.width, spec.height, 0.5, "soft-light");

    const ink = document.createElement("canvas");
    ink.width = canvas.width;
    ink.height = canvas.height;
    const inkCtx = ink.getContext("2d");
    inkCtx.scale(DENSITY, DENSITY);
    inkCtx.font = font;
    inkCtx.letterSpacing = `${0.05 * spec.text}px`;
    inkCtx.textBaseline = "alphabetic";
    inkCtx.fillStyle = resolved.inkColor;

    // Each letter and its halo are drawn as one opaque unit, then laid down at the letter's ink density,
    // the way CSS applies opacity to a whole letter. Drawing them separately would double up inside the stroke.
    const pad = 4;
    const glyphW = Math.ceil(size * 2 + pad * 2);
    const glyphH = Math.ceil(size * 1.7 + pad * 2);
    const ascent = Math.ceil(size);
    const unit = document.createElement("canvas");
    unit.width = glyphW * DENSITY;
    unit.height = glyphH * DENSITY;
    const unitCtx = unit.getContext("2d");
    unitCtx.scale(DENSITY, DENSITY);
    unitCtx.font = font;
    unitCtx.letterSpacing = `${0.05 * spec.text}px`;
    unitCtx.textBaseline = "alphabetic";
    unitCtx.fillStyle = resolved.inkColor;
    unitCtx.shadowColor = resolved.inkColor;
    unitCtx.strokeStyle = resolved.inkColor;
    unitCtx.lineJoin = "round";
    unitCtx.lineWidth = strokeWidth * spec.text;

    pageLines.forEach((line, lineIndex) => {
      if (!line) return;
      const lineOffset = lineStart[pageIndex * perPage + lineIndex] ?? 0;
      const baseline = top + lineIndex * lineHeight + baselineIn;
      const glyphs = graphemes(line);
      let prefix = "";
      glyphs.forEach((glyph, glyphIndex) => {
        const x = side + (prefix ? inkCtx.measureText(prefix).width : 0);
        prefix += glyph;
        if (!glyph.trim()) return;
        // Same per-letter ink density as the writing screen (Typewriter.jsx renderInk).
        const index = lineOffset + prefix.length - glyph.length;
        const pressure = screenHash(index, glyph.codePointAt(0));
        const bleed = (0.15 + screenHash(index, 2) * 0.35) * ribbon.bleed;
        const density = Math.min(1, (0.7 + pressure * 0.3) * ribbon.density * darkness);
        if (!haloOn) {
          unitCtx.shadowBlur = 0;
          unitCtx.shadowOffsetX = 0;
          unitCtx.shadowOffsetY = 0;
        } else {
          unitCtx.shadowBlur = bleed * DENSITY * spec.text;
          unitCtx.shadowOffsetX = shadowX * DENSITY * spec.text;
          unitCtx.shadowOffsetY = shadowY * DENSITY * spec.text;
        }
        // The same per-letter offset the writing screen gives each key strike.
        const dx = (screenHash(index, 5) - 0.5) * 0.45 * spec.text;
        const dy = (screenHash(index, 4) - 0.5) * 0.8 * spec.text;
        const gx = x + dx;
        const gy = baseline + dy;
        unitCtx.clearRect(0, 0, glyphW, glyphH);
        const ux = gx - Math.floor(gx) + pad;
        const uy = gy - Math.floor(gy) + ascent + pad;
        unitCtx.fillText(glyph, ux, uy);
        if (strokeWidth > 0) unitCtx.strokeText(glyph, ux, uy);
        inkCtx.globalAlpha = density;
        inkCtx.drawImage(unit, Math.floor(gx) - pad, Math.floor(gy) - ascent - pad, glyphW, glyphH);
      });
      inkCtx.globalAlpha = 1;
    });

    // Ribbon wear: the same speckle mask the writing surface applies to its ink layer.
    inkCtx.save();
    inkCtx.setTransform(1, 0, 0, 1, 0, 0);
    inkCtx.shadowColor = "transparent";
    inkCtx.globalCompositeOperation = "destination-in";
    const mask = document.createElement("canvas");
    mask.width = canvas.width;
    mask.height = canvas.height;
    const maskCtx = mask.getContext("2d");
    maskCtx.fillStyle = `rgba(0,0,0,${1 - ribbon.distress * 0.45})`;
    maskCtx.fillRect(0, 0, mask.width, mask.height);
    if (distressTexture) {
      const step = 180 * k * DENSITY;
      for (let y = 0; y < mask.height; y += step) {
        for (let x = 0; x < mask.width; x += step) maskCtx.drawImage(distressTexture, x, y, step, step);
      }
    }
    inkCtx.drawImage(mask, 0, 0);
    inkCtx.restore();

    ctx.save();
    ctx.globalCompositeOperation = blend;
    ctx.drawImage(flat ? ink : roughenInk(ink, DENSITY * spec.text), 0, 0, spec.width, spec.height);
    ctx.restore();

    if (scene) ctx.drawImage(scene, 0, 0, spec.width, spec.height);

    if (WASH[themeId]) {
      const edge = ctx.createRadialGradient(
        spec.width / 2, spec.height / 2, Math.min(spec.width, spec.height) * 0.3,
        spec.width / 2, spec.height / 2, Math.max(spec.width, spec.height) * 0.72
      );
      edge.addColorStop(0, "rgba(0,0,0,0)");
      edge.addColorStop(1, WASH[themeId]);
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, spec.width, spec.height);
    }

    if (night) {
      const last = Math.max(0, pageLines.length - 1);
      const tail = pageLines[last] ?? "";
      const cx = Math.min(side + (tail ? measure.measureText(tail).width : 0), spec.width - side);
      const cy = top + last * lineHeight + lineHeight;
      lampShade(ctx, spec, k, state.lamp, cx, cy);
    }

    return canvas;
  });

  // The carriage sits under the last line of the last page, parked where the next letter would go.
  if (includeCarriage) {
    const pageLines = used[used.length - 1];
    const last = Math.max(0, pageLines.length - 1);
    const tail = pageLines[last] ?? "";
    const limit = 56 * k;
    const x = Math.min(Math.max(side + (tail ? measure.measureText(tail).width : 0), limit), spec.width - limit);
    const railY = top + (last + 1) * lineHeight + RAIL_DROP * k;
    const stage = await carriageImage(state.machine, spec.width, k, x);
    if (stage) {
      const ctx = pages[pages.length - 1].getContext("2d");
      ctx.drawImage(stage, 0, railY - (STAGE_HEIGHT * k) / 2, spec.width, STAGE_HEIGHT * k);
    }
  }

  pages.truncated = truncated;
  return pages;
}
