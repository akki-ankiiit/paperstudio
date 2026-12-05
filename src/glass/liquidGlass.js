/**
 * Liquid Glass for live DOM content.
 *
 * Ported from iyinchao/liquid-glass-studio (MIT). The studio's shader refracts a background
 * texture it owns; a page can't hand a WebGL canvas its live pixels, so the same maths is
 * baked into two small images instead:
 *   - a displacement map (edge refraction from Snell's law, one SDF normal per pixel), used by an
 *     SVG filter inside `backdrop-filter`, with a per-channel offset for dispersion;
 *   - a rim image (fresnel + angled glare) drawn over the surface.
 * Refraction needs Chromium (`backdrop-filter: url()`); other engines keep blur + the rim.
 */

const MAX_DISP = 32;

export const supportsRefraction = (() => {
  if (typeof navigator === "undefined" || typeof CSS === "undefined") return false;
  const ua = navigator.userAgent;
  if (!/Chrome\//.test(ua) || /CriOS|EdgiOS|FxiOS|OPR\//.test(ua)) return false;
  return CSS.supports("backdrop-filter", "url(#x)");
})();

const safeAsin = x => Math.asin(Math.min(1, Math.max(-1, x)));

function roundedRect(px, py, w, h, r) {
  const hx = w / 2;
  const hy = h / 2;
  const qx = Math.abs(px - hx) - (hx - r);
  const qy = Math.abs(py - hy) - (hy - r);
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  const outside = Math.hypot(ox, oy);
  const dist = outside + Math.min(Math.max(qx, qy), 0) - r;
  let nx;
  let ny;
  if (outside > 0) {
    nx = (ox / outside) * Math.sign(px - hx || 1);
    ny = (oy / outside) * Math.sign(py - hy || 1);
  } else if (qx > qy) {
    nx = Math.sign(px - hx || 1);
    ny = 0;
  } else {
    nx = 0;
    ny = Math.sign(py - hy || 1);
  }
  return { dist, nx, ny };
}

function edgeFactor(inside, thickness, factor) {
  if (inside >= thickness) return 0;
  const ratio = 1 - inside / thickness;
  const thetaI = safeAsin(ratio * ratio);
  const thetaT = safeAsin(Math.sin(thetaI) / factor);
  return Math.min(3, Math.max(0, -Math.tan(thetaT - thetaI)));
}

export function buildGlass({
  width,
  height,
  radius,
  thickness = 14,
  factor = 1.5,
  distance = 7,
  dispersion = 0.04,
  rim = 0.5,
  glareAngle = (-45 * Math.PI) / 180,
  dpr = 1
}) {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const r = Math.min(radius, w / 2, h / 2);

  const map = document.createElement("canvas");
  map.width = w;
  map.height = h;
  const mapCtx = map.getContext("2d");
  const mapData = mapCtx.createImageData(w, h);

  const px = mapData.data;
  for (let i = 0; i < px.length; i += 4) {
    px[i] = 128;
    px[i + 1] = 128;
    px[i + 2] = 128;
    px[i + 3] = 255;
  }

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (x > thickness && x < w - thickness && y > thickness && y < h - thickness) continue;
      const i = (y * w + x) * 4;
      const { dist, nx, ny } = roundedRect(x + 0.5, y + 0.5, w, h, r);
      const f = dist < 0 ? edgeFactor(-dist, thickness, factor) : 0;
      const dx = -nx * f * distance;
      const dy = -ny * f * distance;
      mapData.data[i] = 128 + 127 * (dx / MAX_DISP);
      mapData.data[i + 1] = 128 + 127 * (dy / MAX_DISP);
    }
  }
  mapCtx.putImageData(mapData, 0, 0);

  const scale = Math.max(1, Math.min(2, dpr));
  const rw = Math.round(w * scale);
  const rh = Math.round(h * scale);
  const rimCanvas = document.createElement("canvas");
  rimCanvas.width = rw;
  rimCanvas.height = rh;
  const rimCtx = rimCanvas.getContext("2d");
  const rimData = rimCtx.createImageData(rw, rh);
  const band = 7;

  const edge = band * scale;
  for (let y = 0; y < rh; y += 1) {
    for (let x = 0; x < rw; x += 1) {
      if (x > edge && x < rw - edge && y > edge && y < rh - edge) continue;
      const { dist, nx, ny } = roundedRect((x + 0.5) / scale, (y + 0.5) / scale, w, h, r);
      const inside = -dist;
      if (inside < 0 || inside > band) continue;

      const fresnel = Math.min(1, Math.max(0, (1 - inside / band) ** 5));
      const angle = (Math.atan2(ny, nx) - Math.PI / 4 + glareAngle) * 2;
      const lobe = Math.max(0, 0.5 + 0.5 * Math.sin(angle));
      const glare = lobe ** 1.4 * (1 - inside / band) ** 2;
      const alpha = Math.min(1, (fresnel * 0.28 + glare * 0.55) * rim);

      const i = (y * rw + x) * 4;
      rimData.data[i] = 255;
      rimData.data[i + 1] = 255;
      rimData.data[i + 2] = 255;
      rimData.data[i + 3] = Math.round(alpha * 255);
    }
  }
  rimCtx.putImageData(rimData, 0, 0);

  return {
    width: w,
    height: h,
    scale: MAX_DISP * 2,
    dispersion,
    map: map.toDataURL("image/png"),
    rim: rimCanvas.toDataURL("image/png")
  };
}

const SVG_NS = "http://www.w3.org/2000/svg";
let host = null;

function svgHost() {
  if (host) return host;
  host = document.createElementNS(SVG_NS, "svg");
  host.setAttribute("width", "0");
  host.setAttribute("height", "0");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
  document.body.appendChild(host);
  return host;
}

export function writeFilter(id, glass) {
  const { width, height, scale, dispersion, map } = glass;
  let filter = svgHost().querySelector(`#${id}`);
  if (!filter) {
    filter = document.createElementNS(SVG_NS, "filter");
    filter.setAttribute("id", id);
    svgHost().appendChild(filter);
  }

  const channel = (name, matrix, k) => `
    <feDisplacementMap in="SourceGraphic" in2="map" scale="${(scale * k).toFixed(2)}"
      xChannelSelector="R" yChannelSelector="G" result="d${name}" />
    <feColorMatrix in="d${name}" type="matrix" values="${matrix}" result="c${name}" />`;

  filter.setAttribute("filterUnits", "userSpaceOnUse");
  filter.setAttribute("primitiveUnits", "userSpaceOnUse");
  filter.setAttribute("x", "0");
  filter.setAttribute("y", "0");
  filter.setAttribute("width", String(width));
  filter.setAttribute("height", String(height));
  filter.setAttribute("color-interpolation-filters", "sRGB");
  filter.innerHTML = `
    <feImage href="${map}" x="0" y="0" width="${width}" height="${height}"
      preserveAspectRatio="none" result="map" />
    ${channel("R", "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0", 1 - dispersion)}
    ${channel("G", "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0", 1)}
    ${channel("B", "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0", 1 + dispersion)}
    <feBlend in="cR" in2="cG" mode="screen" result="rg" />
    <feBlend in="rg" in2="cB" mode="screen" />`;
}

export function removeFilter(id) {
  svgHost().querySelector(`#${id}`)?.remove();
}
