const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

async function deflate(bytes) {
  const stream = new CompressionStream("deflate");
  const writer = stream.writable.getWriter();
  writer.write(bytes);
  writer.close();
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}

/**
 * Filters one scanline with PNG filter `type` into `out` at `offset`.
 * `rgb` is tightly packed 8-bit RGB.
 */
function filterRow(rgb, stride, y, type, out, offset) {
  const row = y * stride;
  const prev = row - stride;
  for (let x = 0; x < stride; x++) {
    const cur = rgb[row + x];
    const a = x >= 3 ? rgb[row + x - 3] : 0;
    const b = y > 0 ? rgb[prev + x] : 0;
    let value;
    if (type === 0) value = cur;
    else if (type === 1) value = cur - a;
    else if (type === 2) value = cur - b;
    else if (type === 3) value = cur - ((a + b) >> 1);
    else {
      const c = x >= 3 && y > 0 ? rgb[prev + x - 3] : 0;
      const p = a + b - c;
      const pa = Math.abs(p - a);
      const pb = Math.abs(p - b);
      const pc = Math.abs(p - c);
      value = cur - (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
    }
    out[offset + x] = value & 255;
  }
}

/**
 * Lossless PNG for an opaque canvas. Same pixels as `canvas.toBlob`, but each row picks the
 * filter that compresses best and the alpha channel is dropped, which is roughly a third smaller.
 * Falls back to the browser encoder where CompressionStream is unavailable.
 */
export async function canvasToPng(canvas) {
  const browser = () =>
    new Promise((resolve, reject) =>
      canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error("The image could not be created."))), "image/png")
    );

  if (typeof CompressionStream !== "function") return browser();

  try {
    const { width, height } = canvas;
    const rgba = canvas.getContext("2d").getImageData(0, 0, width, height).data;

    const stride = width * 3;
    const rgb = new Uint8Array(stride * height);
    for (let i = 0, j = 0; i < rgba.length; i += 4) {
      rgb[j++] = rgba[i];
      rgb[j++] = rgba[i + 1];
      rgb[j++] = rgba[i + 2];
    }

    const raw = new Uint8Array((stride + 1) * height);
    const trial = new Uint8Array(stride);

    for (let y = 0; y < height; y++) {
      let best = 0;
      let bestScore = Infinity;
      for (let type = 0; type < 5; type++) {
        filterRow(rgb, stride, y, type, trial, 0);
        let score = 0;
        for (let x = 0; x < stride; x++) score += trial[x] < 128 ? trial[x] : 256 - trial[x];
        if (score < bestScore) {
          bestScore = score;
          best = type;
        }
      }
      const start = y * (stride + 1);
      raw[start] = best;
      filterRow(rgb, stride, y, best, raw, start + 1);
    }

    const header = new Uint8Array(13);
    const view = new DataView(header.buffer);
    view.setUint32(0, width);
    view.setUint32(4, height);
    header[8] = 8; // bit depth
    header[9] = 2; // truecolour, no alpha

    return new Blob(
      [new Uint8Array(SIGNATURE), chunk("IHDR", header), chunk("IDAT", await deflate(raw)), chunk("IEND", new Uint8Array(0))],
      { type: "image/png" }
    );
  } catch {
    return browser();
  }
}
