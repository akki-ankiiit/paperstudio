import * as THREE from "three";

// Satin ribbons tied onto the carriage and the rail: bands that follow the shell,
// bows, and tails that flutter in the wind and trail behind the carriage as it moves.
// Everything is built in the model's own units (the shell is ~1.5 wide, ~0.42 tall).

export const RIBBON_STYLES = {
  none: { label: "None" },
  bow: { label: "Bow" },
  gift: { label: "Gift wrap" },
  bands: { label: "Twin bands" },
  streamers: { label: "Streamers" }
};

export const RIBBON_COLORS = [
  { name: "Crimson", value: "#a3283a" },
  { name: "Blush", value: "#e8a5b0" },
  { name: "Gold", value: "#c9a24a" },
  { name: "Sage", value: "#8ea67f" },
  { name: "Teal", value: "#2f7f7a" },
  { name: "Navy", value: "#2c3e66" },
  { name: "Lilac", value: "#a993cf" },
  { name: "Coral", value: "#e2725b" },
  { name: "Ivory", value: "#f2ece0" },
  { name: "Black", value: "#1d1b1a" }
];

export const WIND = {
  still: { label: "Still", amount: 0 },
  breeze: { label: "Breeze", amount: 0.6 },
  gusty: { label: "Gusty", amount: 1 }
};

const UP = new THREE.Vector3(0, 1, 0);

function satin(color) {
  // a touch deeper than the swatch, since tone mapping and the room light lift it
  const base = new THREE.Color(color).multiplyScalar(0.78);
  const hsl = {};
  base.getHSL(hsl);
  return new THREE.MeshPhysicalMaterial({
    color: base,
    roughness: 0.48,
    metalness: 0,
    sheen: 0.55,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color().setHSL(hsl.h, hsl.s * 0.8, Math.min(0.85, hsl.l + 0.18)),
    clearcoat: 0.18,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.6,
    side: THREE.DoubleSide
  });
}

/** A second colour that sits well beside the first: lighter for dark ribbons, deeper for light ones. */
function accentOf(color) {
  const c = new THREE.Color(color);
  const hsl = {};
  c.getHSL(hsl);
  return hsl.l > 0.6 ? c.clone().lerp(new THREE.Color("#5a4a3a"), 0.35) : c.clone().lerp(new THREE.Color("#fff6e8"), 0.45);
}

/** An indexed strip of quads; `write` fills its two edges each time it changes. */
function strip(segments) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array((segments + 1) * 6), 3));
  const index = [];
  for (let i = 0; i < segments; i += 1) {
    const a = i * 2;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  geometry.setIndex(index);
  return geometry;
}

function write(geometry, left, right) {
  const pos = geometry.attributes.position.array;
  for (let i = 0; i < left.length; i += 1) {
    pos[i * 6] = left[i].x;
    pos[i * 6 + 1] = left[i].y;
    pos[i * 6 + 2] = left[i].z;
    pos[i * 6 + 3] = right[i].x;
    pos[i * 6 + 4] = right[i].y;
    pos[i * 6 + 5] = right[i].z;
  }
  geometry.attributes.position.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
}

let probe = null;

/**
 * The shell's cross-section at a given slice, found by casting rays in towards
 * its core, then pushed out a touch so a band sits on the surface.
 * axis "x" slices across the capsule, "z" along it.
 */
function outline(shell, axis, at, pad = 0.012) {
  if (!probe || probe.geometry !== shell.geometry) {
    probe = new THREE.Mesh(shell.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    probe.updateMatrixWorld(true);
  }
  const ray = new THREE.Raycaster();
  const steps = 72;
  const cy = 0.232;
  const center = axis === "x" ? new THREE.Vector3(at, cy, 0) : new THREE.Vector3(0, cy, at);
  const points = [];
  for (let i = 0; i < steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    const dir = axis === "x"
      ? new THREE.Vector3(0, Math.sin(a), Math.cos(a))
      : new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
    ray.set(center.clone().addScaledVector(dir, 3), dir.clone().negate());
    const hit = ray.intersectObject(probe, false)[0];
    if (hit) points.push(hit.point.addScaledVector(dir, pad));
  }
  return points;
}

function band(points, axis, width, material) {
  const closed = [...points, points[0]];
  const geometry = strip(closed.length - 1);
  const offset = axis === "x" ? new THREE.Vector3(width / 2, 0, 0) : new THREE.Vector3(0, 0, width / 2);
  write(geometry, closed.map(p => p.clone().sub(offset)), closed.map(p => p.clone().add(offset)));
  return new THREE.Mesh(geometry, material);
}

function ring(center, radius, width, material) {
  const points = [];
  for (let i = 0; i <= 40; i += 1) {
    const a = (i / 40) * Math.PI * 2;
    points.push(new THREE.Vector3(center.x, center.y + Math.sin(a) * radius, center.z + Math.cos(a) * radius));
  }
  const geometry = strip(40);
  const half = new THREE.Vector3(width / 2, 0, 0);
  write(geometry, points.map(p => p.clone().sub(half)), points.map(p => p.clone().add(half)));
  return new THREE.Mesh(geometry, material);
}

/** One bow loop: a pinched teardrop that rises and puffs out from the knot. */
function loop(side, { length, height, width, lift, angle }, material) {
  const segments = 36;
  const out = new THREE.Vector3(side * Math.cos(angle), 0, -Math.sin(angle));
  const across = new THREE.Vector3().crossVectors(UP, out).normalize();
  const center = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const reach = length * Math.pow(Math.sin(Math.PI * t), 0.75);
    const spread = height * 0.5 * Math.sin(Math.PI * 2 * t);
    center.push(
      out.clone().multiplyScalar(reach)
        .addScaledVector(across, spread)
        .addScaledVector(UP, lift * Math.pow(Math.sin(Math.PI * t), 1.4))
    );
  }
  const left = [];
  const right = [];
  center.forEach((p, i) => {
    const next = center[Math.min(segments, i + 1)];
    const prev = center[Math.max(0, i - 1)];
    const tangent = next.clone().sub(prev).normalize();
    const normal = new THREE.Vector3().crossVectors(tangent, UP).normalize();
    // the ribbon tips up a little towards its outer edge so the satin catches light
    const edge = normal.multiplyScalar(width / 2).addScaledVector(UP, width * 0.18);
    left.push(p.clone().sub(edge));
    right.push(p.clone().add(edge));
  });
  const geometry = strip(segments);
  write(geometry, left, right);
  return new THREE.Mesh(geometry, material);
}

function knot(size, material) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), material);
  mesh.scale.set(size, size * 0.62, size * 0.85);
  return mesh;
}

/**
 * A free tail of ribbon. Its centre line streams out along `dir`, droops, and is
 * pushed around by the wind and by the carriage's own movement.
 */
class Tail {
  constructor({ origin, dir, length, width, droop = 0.28, floor = 0.05, phase = 0, segments = 26, carried = true }, material) {
    this.origin = origin;
    this.dir = dir.clone().normalize();
    this.side = new THREE.Vector3().crossVectors(UP, this.dir).normalize();
    this.length = length;
    this.width = width;
    this.droop = droop;
    this.floor = floor;
    this.phase = phase;
    this.segments = segments;
    this.carried = carried;
    this.geometry = strip(segments);
    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
    this.left = Array.from({ length: segments + 1 }, () => new THREE.Vector3());
    this.right = Array.from({ length: segments + 1 }, () => new THREE.Vector3());
  }

  update(time, { wind, lean, bounce }) {
    const { origin, dir, side, length, width, segments } = this;
    const gust = 0.65 + 0.25 * Math.sin(time * 0.7 + this.phase) + 0.1 * Math.sin(time * 2.3 + this.phase * 2);
    const amp = 0.035 + 0.11 * wind * gust;
    const speed = 2.4 + wind * 3.2;
    const sway = this.carried ? lean : 0;
    const p = new THREE.Vector3();
    const w = new THREE.Vector3();
    for (let i = 0; i <= segments; i += 1) {
      const s = i / segments;
      const wave = Math.sin(s * 9 - time * speed + this.phase);
      const flutter = Math.sin(s * 14 - time * speed * 1.6 + this.phase * 1.7);
      p.copy(origin).addScaledVector(dir, length * s * (1 - 0.12 * Math.abs(sway) * s));
      p.addScaledVector(side, amp * Math.pow(s, 1.3) * wave + sway * length * 0.55 * s * s);
      p.y = Math.max(this.floor, origin.y - this.droop * Math.pow(s, 1.5) + amp * 0.6 * s * flutter + bounce * s);
      const twist = (0.25 + wind * 0.6) * s * Math.sin(s * 6 - time * speed * 0.8 + this.phase);
      w.copy(side).multiplyScalar(Math.cos(twist)).addScaledVector(UP, Math.sin(twist)).multiplyScalar(width / 2);
      // a slanted cut at the end, mirrored left and right, reads as a snipped ribbon
      const cut = s === 1 ? width * 0.7 * Math.sign(this.dir.x || 1) : 0;
      this.left[i].copy(p).sub(w).addScaledVector(dir, cut * 0.5);
      this.right[i].copy(p).add(w).addScaledVector(dir, -cut * 0.5);
    }
    write(this.geometry, this.left, this.right);
  }
}

/** A complete bow: two loops, a knot and two tails, centred on `at`. */
function bow(at, size, material, tails, { carried = true, floor = 0.05, tailLength = 0.85 } = {}) {
  const group = new THREE.Group();
  group.position.copy(at);
  const shape = { length: 0.27 * size, height: 0.2 * size, width: 0.075 * size, lift: 0.07 * size, angle: 0.28 };
  group.add(loop(-1, shape, material), loop(1, shape, material));
  const k = knot(0.055 * size, material);
  k.position.y = 0.012 * size;
  group.add(k);
  [[-1, 0.4], [1, 2.1]].forEach(([dirX, phase]) => {
    const tail = new Tail({
      origin: new THREE.Vector3(dirX * 0.02 * size, -0.004, 0.03 * size),
      dir: new THREE.Vector3(dirX * 0.42, 0, 1),
      length: tailLength * size,
      width: 0.07 * size,
      droop: 0.32 * size,
      floor: floor - at.y,
      phase,
      carried
    }, material);
    group.add(tail.mesh);
    tails.push(tail);
  });
  return group;
}

function topOf(shell, x, z = 0) {
  const pts = outline(shell, "x", x, 0.012);
  let best = pts[0];
  pts.forEach(p => {
    if (Math.abs(p.z - z) < Math.abs(best.z - z) && p.y > 0.3) best = p;
  });
  return best.y;
}

/**
 * Build the ribbons for a machine. Returns null when there's nothing to add.
 * update(time, { vx, press }) animates the tails; dispose() removes everything.
 */
export function buildDecor(built, { ribbon = "none", ribbonColor = RIBBON_COLORS[0].value, railTies = false, wind = "breeze" } = {}) {
  if ((ribbon === "none" || !RIBBON_STYLES[ribbon]) && !railTies) return null;
  const shell = built.shell;
  const main = satin(ribbonColor);
  const accent = satin(accentOf(ribbonColor));
  const materials = [main, accent];
  const tails = [];
  const onCarriage = new THREE.Group();
  const onRail = new THREE.Group();
  const bows = [];

  if (shell && ribbon !== "none") {
    if (ribbon === "bow" || ribbon === "gift") {
      const x = 0.3;
      const z = ribbon === "gift" ? 0.12 : 0.02;
      onCarriage.add(band(outline(shell, "x", x), "x", 0.085, main));
      if (ribbon === "gift") onCarriage.add(band(outline(shell, "z", z), "z", 0.085, main));
      const b = bow(new THREE.Vector3(x, topOf(shell, x, z) + 0.01, z), 1, main, tails);
      onCarriage.add(b);
      bows.push(b);
    }

    if (ribbon === "bands") {
      [[0.18, main], [0.56, accent]].forEach(([x, material], i) => {
        onCarriage.add(band(outline(shell, "x", x), "x", 0.055, material));
        if (i === 0) onCarriage.add(band(outline(shell, "x", x + 0.075, 0.01), "x", 0.022, accent));
        const top = topOf(shell, x, 0.18);
        const b = bow(new THREE.Vector3(x, top + 0.006, 0.18), 0.55, material, tails, { tailLength: 1.1 });
        onCarriage.add(b);
        bows.push(b);
      });
    }

    if (ribbon === "streamers") {
      const x = 0.7;
      onCarriage.add(band(outline(shell, "x", x - 0.05), "x", 0.05, main));
      const anchor = new THREE.Vector3(x - 0.05, 0.36, 0.05);
      const k = knot(0.05, main);
      k.position.copy(anchor);
      onCarriage.add(k);
      [[0.9, 0.5, main, 1.3], [0.55, 0.8, accent, 1.15], [0.25, 1, main, 1.0], [1.2, 0.15, accent, 0.95]].forEach(([dx, dz, material, len], i) => {
        const tail = new Tail({
          origin: anchor.clone(),
          dir: new THREE.Vector3(dx, 0, dz),
          length: len,
          width: 0.045,
          droop: 0.3,
          phase: i * 1.3
        }, material);
        onCarriage.add(tail.mesh);
        tails.push(tail);
      });
    }
  }

  if (railTies && built.pipe && built.collars?.length) {
    const box = new THREE.Box3();
    const pipeBox = new THREE.Box3().setFromObject(built.pipe);
    const toLocal = v => built.root.worldToLocal(v.clone());
    const pMin = toLocal(pipeBox.min);
    const pMax = toLocal(pipeBox.max);
    const cy = (pMin.y + pMax.y) / 2;
    const radius = (pMax.y - pMin.y) / 2 + 0.012;
    built.collars.forEach(collar => {
      box.setFromObject(collar);
      const min = toLocal(box.min);
      const max = toLocal(box.max);
      const left = (min.x + max.x) / 2 < 0;
      const x = left ? max.x + 0.16 : min.x - 0.16;
      onRail.add(ring(new THREE.Vector3(x, cy, 0), radius, 0.07, main));
      onRail.add(ring(new THREE.Vector3(x + (left ? 0.07 : -0.07), cy, 0), radius, 0.025, accent));
      const b = bow(new THREE.Vector3(x, cy + radius + 0.005, 0.02), 0.6, main, tails, { carried: false, tailLength: 1.05, floor: 0.04 });
      b.rotation.y = left ? 0.25 : -0.25;
      onRail.add(b);
      bows.push(b);
    });
  }

  built.carriage.add(onCarriage);
  built.root.add(onRail);

  const amount = WIND[wind]?.amount ?? WIND.breeze.amount;
  let lean = 0;

  return {
    animated: tails.length > 0 && amount > 0,
    update(time, { vx = 0, press = 0, dt = 0.016 } = {}) {
      // The tails trail behind: moving right swings them left. Eased so they settle softly.
      const target = Math.max(-1, Math.min(1, -vx / 700));
      lean += (target - lean) * Math.min(1, dt * 5);
      const bounce = -press * 0.004;
      tails.forEach(t => t.update(time, { wind: amount, lean, bounce }));
      bows.forEach((b, i) => {
        b.rotation.z = Math.sin(time * 1.6 + i) * 0.04 * amount;
        b.rotation.x = Math.sin(time * 1.1 + i * 2) * 0.03 * amount + press * 0.008;
      });
    },
    dispose() {
      onCarriage.removeFromParent();
      onRail.removeFromParent();
      [onCarriage, onRail].forEach(group => group.traverse(node => node.geometry?.dispose()));
      materials.forEach(m => m.dispose());
    }
  };
}
