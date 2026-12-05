import * as THREE from "three";

/**
 * Hand-drawn artwork for the carriage shell. Each pattern is painted into a
 * seamless tile (white motif, transparent ground) and projected onto the shell
 * triplanar-style, then tinted with the art colour in the shader (finishes.js).
 * `scale` is tiles per model unit; the shell is about 1.5 units wide.
 */
export const ART = {
  none: { label: "Plain" },
  filigree: { label: "Filigree", scale: 0.95 },
  floral: { label: "Florals", scale: 0.9 },
  vines: { label: "Vines", scale: 0.85 },
  waves: { label: "Waves", scale: 0.95 },
  celestial: { label: "Celestial", scale: 0.95 },
  deco: { label: "Art deco", scale: 1.25 },
  polka: { label: "Polka", scale: 1.4 }
};

export const ART_COLORS = [
  { name: "Gold leaf", value: "#c8963e", metal: 1 },
  { name: "Silver leaf", value: "#d6dade", metal: 1 },
  { name: "Ivory", value: "#f6f0e1", metal: 0 },
  { name: "Ink", value: "#24211d", metal: 0 },
  { name: "Rose", value: "#d98a9a", metal: 0 },
  { name: "Sage", value: "#7f9b74", metal: 0 },
  { name: "Cobalt", value: "#33598f", metal: 0 },
  { name: "Vermilion", value: "#c8462e", metal: 0 }
];

export const artInk = value => ART_COLORS.find(c => c.value === value) ?? ART_COLORS[0];

const S = 512;
const TAU = Math.PI * 2;

/** Draw a motif at (x, y) and at every wrapped copy so the tile repeats seamlessly. */
function wrapped(ctx, x, y, reach, draw) {
  for (const dx of [-S, 0, S]) {
    for (const dy of [-S, 0, S]) {
      const px = x + dx;
      const py = y + dy;
      if (px + reach < 0 || px - reach > S || py + reach < 0 || py - reach > S) continue;
      ctx.save();
      ctx.translate(px, py);
      draw(ctx);
      ctx.restore();
    }
  }
}

function lens(ctx, len, w) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * w, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * w, 0, 0);
  ctx.fill();
}

function flower(ctx, r) {
  for (let i = 0; i < 5; i += 1) {
    ctx.save();
    ctx.rotate((i / 5) * TAU);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.55, r * 0.36, r * 0.52, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0, TAU);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.12, 0, TAU);
  ctx.fill();
}

function star(ctx, r, points = 4, inner = 0.28) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const a = (i / (points * 2)) * TAU - Math.PI / 2;
    const rr = i % 2 ? r * inner : r;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

function spiral(ctx, r, turns, dir = 1) {
  ctx.beginPath();
  const steps = 60;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const a = dir * t * turns * TAU;
    const rr = r * (1 - t * 0.85);
    ctx.lineTo(Math.cos(a) * rr - r, Math.sin(a) * rr);
  }
  ctx.stroke();
}

const PAINTERS = {
  filigree(ctx) {
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    const motif = c => {
      for (let q = 0; q < 4; q += 1) {
        c.save();
        c.rotate((q / 4) * TAU);
        c.beginPath();
        c.moveTo(0, -18);
        c.bezierCurveTo(30, -40, 70, -30, 74, -70);
        c.stroke();
        c.save();
        c.translate(74, -70);
        c.rotate(-0.6);
        spiral(c, 16, 1.4, -1);
        c.restore();
        c.beginPath();
        c.moveTo(14, -30);
        c.bezierCurveTo(10, -60, 34, -80, 20, -104);
        c.stroke();
        c.save();
        c.translate(48, -58);
        c.rotate(-1.1);
        lens(c, 26, 0.32);
        c.restore();
        c.restore();
      }
      c.beginPath();
      c.moveTo(0, -24);
      c.lineTo(16, 0);
      c.lineTo(0, 24);
      c.lineTo(-16, 0);
      c.closePath();
      c.fill();
    };
    wrapped(ctx, 128, 128, 130, motif);
    wrapped(ctx, 384, 384, 130, motif);
    const dot = c => { c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.fill(); };
    [[384, 128], [128, 384]].forEach(([x, y]) => {
      wrapped(ctx, x, y, 30, c => { star(c, 22, 4, 0.35); });
      [[0, -40], [40, 0], [0, 40], [-40, 0]].forEach(([dx, dy]) => wrapped(ctx, x + dx, y + dy, 10, dot));
    });
  },

  floral(ctx) {
    const blooms = [[100, 110, 58], [356, 74, 48], [236, 300, 64], [446, 392, 44], [86, 440, 40]];
    blooms.forEach(([x, y, r], i) => {
      wrapped(ctx, x, y, r * 2.2, c => {
        c.save();
        c.rotate(i * 1.3);
        c.save(); c.translate(r * 0.7, r * 0.2); c.rotate(0.4); lens(c, r * 1.15, 0.34); c.restore();
        c.save(); c.translate(-r * 0.5, r * 0.6); c.rotate(2.2); lens(c, r * 0.95, 0.34); c.restore();
        c.restore();
        flower(c, r);
      });
    });
    const dot = c => { c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fill(); };
    [[200, 60], [300, 180], [40, 260], [480, 230], [160, 210], [330, 470], [460, 20], [200, 440]].forEach(([x, y]) => wrapped(ctx, x, y, 10, dot));
  },

  vines(ctx) {
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    [128, 384].forEach((base, k) => {
      const y = x => base + 46 * Math.sin((x / S) * TAU * 2 + k * 1.7);
      ctx.beginPath();
      for (let x = -10; x <= S + 10; x += 4) ctx.lineTo(x, y(x));
      ctx.stroke();
      for (let x = 16, i = 0; x < S; x += 32, i += 1) {
        const side = i % 2 ? 1 : -1;
        const dy = (y(x + 1) - y(x - 1)) / 2;
        const angle = Math.atan2(dy, 1) + side * 0.9;
        wrapped(ctx, x, y(x), 60, c => {
          c.rotate(angle);
          lens(c, 42, 0.36);
        });
        if (i % 3 === 1) {
          wrapped(ctx, x + 8, y(x) - side * 30, 20, c => {
            [[0, 0], [9, 5], [2, 11]].forEach(([bx, by]) => { c.beginPath(); c.arc(bx, by, 6, 0, TAU); c.fill(); });
          });
        }
      }
    });
  },

  waves(ctx) {
    const R = 64;
    ctx.lineWidth = 6;
    for (let row = -2; row < S / (R / 2) + 2; row += 1) {
      for (let col = -1; col < S / (R * 2) + 2; col += 1) {
        const x = col * R * 2 + (row % 2 ? R : 0);
        const y = row * (R / 2);
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath();
        ctx.arc(x, y, R - 1, Math.PI, TAU);
        ctx.lineTo(x + R, y + R);
        ctx.lineTo(x - R, y + R);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
        [R - 5, R - 19, R - 33, R - 47].forEach(r => {
          ctx.beginPath();
          ctx.arc(x, y, r, Math.PI, TAU);
          ctx.stroke();
        });
      }
    }
  },

  celestial(ctx) {
    const stars = [[90, 80, 40], [330, 140, 28], [210, 330, 46], [450, 420, 30], [60, 360, 22], [420, 40, 18], [300, 470, 20], [160, 200, 16]];
    stars.forEach(([x, y, r]) => wrapped(ctx, x, y, r, c => star(c, r, 4, 0.22)));
    const moon = c => {
      c.beginPath();
      c.arc(0, 0, 38, 0, TAU);
      c.fill();
      c.globalCompositeOperation = "destination-out";
      c.beginPath();
      c.arc(15, -9, 33, 0, TAU);
      c.fill();
      c.globalCompositeOperation = "source-over";
    };
    wrapped(ctx, 410, 270, 40, moon);
    wrapped(ctx, 150, 470, 40, c => { c.rotate(2.4); moon(c); });
    const dot = r => c => { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); };
    [[250, 60, 6], [40, 190, 5], [380, 340, 5], [120, 280, 4], [280, 230, 4], [480, 160, 6], [20, 470, 5], [350, 400, 4]].forEach(([x, y, r]) => wrapped(ctx, x, y, r, dot(r)));
  },

  deco(ctx) {
    ctx.lineWidth = 5;
    const fan = c => {
      c.beginPath();
      c.arc(0, 0, 112, Math.PI, TAU);
      c.stroke();
      c.beginPath();
      c.arc(0, 0, 70, Math.PI, TAU);
      c.stroke();
      for (let a = 0; a <= 12; a += 1) {
        const t = Math.PI + (a / 12) * Math.PI;
        c.beginPath();
        c.moveTo(Math.cos(t) * 24, Math.sin(t) * 24);
        c.lineTo(Math.cos(t) * 112, Math.sin(t) * 112);
        c.stroke();
      }
      c.beginPath();
      c.arc(0, 0, 20, Math.PI, TAU);
      c.fill();
    };
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const x = col * 256 + (row % 2 ? 128 : 0);
        const y = row * 128 + 120;
        wrapped(ctx, x, y, 120, fan);
      }
    }
  },

  polka(ctx) {
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        const x = col * 128 + (row % 2 ? 64 : 0);
        const y = row * 128 + 64;
        wrapped(ctx, x, y, 40, c => { c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.fill(); });
        wrapped(ctx, x + 64, y + 64, 12, c => { c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill(); });
      }
    }
  }
};

function paint(kind, ink = "#ffffff") {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  PAINTERS[kind]?.(ctx);
  return canvas;
}

const textures = new Map();
let blank = null;

/** The tile as a texture for the shader (alpha carries the motif). */
export function artTexture(kind) {
  if (!PAINTERS[kind]) {
    blank ??= new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
    blank.needsUpdate = true;
    return blank;
  }
  if (!textures.has(kind)) {
    const texture = new THREE.CanvasTexture(paint(kind));
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.NoColorSpace;
    texture.anisotropy = 4;
    textures.set(kind, texture);
  }
  return textures.get(kind);
}

const swatches = new Map();

/** A small flat sample of the artwork on the shell colour, for the settings tiles. */
export function artSwatch(kind, base, ink) {
  const key = `${kind}|${base}|${ink}`;
  if (swatches.has(key)) return swatches.get(key);
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 160, 64);
  if (PAINTERS[kind]) {
    const tile = paint(kind, ink);
    const size = 88 / (ART[kind].scale ?? 1);
    for (let x = 0; x < 160; x += size) {
      for (let y = 0; y < 64; y += size) ctx.drawImage(tile, x, y, size, size);
    }
  }
  const url = canvas.toDataURL();
  swatches.set(key, url);
  return url;
}
