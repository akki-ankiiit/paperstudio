const A4 = { width: 595.28, height: 841.89 };
const encoder = new TextEncoder();

const ascii = text => encoder.encode(text);

function jpegBytes(canvas) {
  const binary = atob(canvas.toDataURL("image/jpeg", 0.92).split(",")[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** PDF text strings: UTF-16BE hex with a BOM, so any title is safe. */
function textString(value) {
  let hex = "FEFF";
  for (let i = 0; i < value.length; i++) hex += value.charCodeAt(i).toString(16).padStart(4, "0");
  return `<${hex}>`;
}

const fixed = n => Number(n.toFixed(2));

/**
 * Minimal dependency-free PDF: one A4 page per canvas, each canvas embedded as a
 * DCT (JPEG) image XObject scaled to fit and centred on the page.
 */
export function canvasesToPdf(canvases, { title = "Paper Studio" } = {}) {
  const parts = [];
  const offsets = [];
  let length = 0;

  const push = chunk => {
    const bytes = typeof chunk === "string" ? ascii(chunk) : chunk;
    parts.push(bytes);
    length += bytes.length;
  };
  const begin = id => { offsets[id] = length; push(`${id} 0 obj\n`); };
  const end = () => push("\nendobj\n");

  const count = canvases.length;
  // 1 catalog, 2 pages, 3 info, then page / content / image per canvas
  const pageId = i => 4 + i * 3;
  const total = 3 + count * 3;

  push("%PDF-1.4\n");
  push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  begin(1);
  push("<< /Type /Catalog /Pages 2 0 R >>");
  end();

  begin(2);
  push(`<< /Type /Pages /Count ${count} /Kids [${canvases.map((_, i) => `${pageId(i)} 0 R`).join(" ")}] >>`);
  end();

  begin(3);
  push(`<< /Title ${textString(title)} /Producer ${textString("Paper Studio")} >>`);
  end();

  canvases.forEach((canvas, i) => {
    const page = pageId(i);
    const jpeg = jpegBytes(canvas);
    // The page takes the sheet's own proportions (A4 stays A4, a phone screen stays tall).
    const pageW = A4.width;
    const pageH = fixed(A4.width * (canvas.height / canvas.width));
    const content = `q ${pageW} 0 0 ${pageH} 0 0 cm /Im0 Do Q`;

    begin(page);
    push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] ` +
      `/Resources << /XObject << /Im0 ${page + 2} 0 R >> /ProcSet [/PDF /ImageC] >> /Contents ${page + 1} 0 R >>`);
    end();

    begin(page + 1);
    push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    end();

    begin(page + 2);
    push(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
    push(jpeg);
    push("\nendstream");
    end();
  });

  const xref = length;
  push(`xref\n0 ${total + 1}\n0000000000 65535 f \n`);
  for (let id = 1; id <= total; id++) push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${total + 1} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  return new Blob(parts, { type: "application/pdf" });
}
