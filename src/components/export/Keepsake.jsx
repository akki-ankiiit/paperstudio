import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { X, Download } from "lucide-react";
import { titleOf } from "../../store/notes";
import { renderPaper, FORMATS } from "../../export/renderPaper";
import { canvasesToPdf } from "../../export/pdf";
import { canvasToPng } from "../../export/png";
import { safeName } from "../../export/names";
import useDialog from "../../hooks/useDialog";
import useSlidingPill from "../../hooks/useSlidingPill";
import useLiquidGlass from "../../hooks/useLiquidGlass";
import "../../styles/library.css";
import "../../styles/glass-modal.css";
import "../../styles/keepsake-glass.css";
import "../../styles/night-modal.css";
import "../../styles/centre-weight.css";
import "../../styles/soft-type.css";
import "../../styles/align-fix.css";
import "../../styles/dark-modal.css";
import "../../styles/light-modal.css";

const FORMAT_OPTIONS = [
  { id: "txt", label: "TXT" },
  { id: "png", label: "PNG" },
  { id: "pdf", label: "PDF" }
];

function download(file) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Share sheet on touch devices that can share files; a plain download everywhere else. */
async function deliver(files, title) {
  const touch = window.matchMedia?.("(pointer: coarse)").matches;
  if (touch && navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files, title });
      return "shared";
    } catch (error) {
      if (error?.name === "AbortError") return "cancelled";
    }
  }
  files.forEach((file, i) => setTimeout(() => download(file), i * 250));
  return "downloaded";
}

function Options({ label, value, children }) {
  const ref = useRef(null);
  useSlidingPill(ref, "[aria-checked='true']", value);
  return (
    <div className="options" role="radiogroup" aria-label={label} ref={ref}>
      <span className="ctl-pill" aria-hidden="true" />
      {children}
    </div>
  );
}

export default function Keepsake({ note, onClose, returnRef, swap = false }) {
  const panel = useRef(null);
  const [format, setFormat] = useState("pdf");
  const [size, setSize] = useState("screen");
  const [carriage, setCarriage] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [picked, setPicked] = useState([]);

  useDialog(panel, { onClose, returnRef });
  useLiquidGlass(panel, {
    refract: !matchMedia("(pointer: coarse)").matches,
    thickness: 20,
    distance: 9,
    delay: 500
  });

  const title = titleOf(note);
  const blank = !note.body.trim();
  const image = format !== "txt";

  // Lay the note out ahead of time, so the page count (and a choice of pages) is known before saving.
  useEffect(() => {
    if (format === "txt" || blank) {
      setSheet(null);
      return undefined;
    }
    let live = true;
    const timer = setTimeout(async () => {
      try {
        const pages = await renderPaper(note, null, { format: size, includeCarriage: carriage });
        if (!live) return;
        setSheet(pages);
        setPicked(pages.map((_, i) => i));
      } catch {
        if (live) setSheet(null);
      }
    }, 200);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [format, size, carriage, blank, note.body]);

  const total = sheet?.length ?? 0;
  const choose = total > 1;
  const nothingPicked = choose && picked.length === 0;

  const toggle = i => setPicked(list => (list.includes(i) ? list.filter(n => n !== i) : [...list, i].sort((a, b) => a - b)));

  async function make() {
    setBusy(true);
    setMessage(null);
    try {
      const base = safeName(title);
      let files;
      let warning = null;

      if (format === "txt") {
        files = [new File([note.body], `${base}.txt`, { type: "text/plain;charset=utf-8" })];
      } else {
        const all = sheet ?? await renderPaper(note, null, { format: size, includeCarriage: carriage });
        const keep = choose ? picked : all.map((_, i) => i);
        const pages = keep.map(i => all[i]);
        if (all.truncated) {
          warning = `Only the first sheet fits a portrait image. ${all.truncated} ${all.truncated === 1 ? "line was" : "lines were"} left out. Choose Screen or A4 to keep it all.`;
        }
        if (format === "pdf") {
          files = [new File([canvasesToPdf(pages, { title })], `${base}.pdf`, { type: "application/pdf" })];
        } else {
          files = await Promise.all(pages.map(async (canvas, i) =>
            new File([await canvasToPng(canvas)], all.length > 1 ? `${base}-${keep[i] + 1}.png` : `${base}.png`, { type: "image/png" })
          ));
        }
      }

      const result = await deliver(files, title);
      if (result !== "cancelled") {
        setMessage({ kind: warning ? "warn" : "ok", text: warning ?? (result === "shared" ? "Shared." : "Your keepsake is on its way to Downloads.") });
      }
    } catch (error) {
      setMessage({ kind: "error", text: `Could not make the keepsake: ${error?.message ?? error}` });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <motion.button
        aria-label="Close keepsake"
        className="keepsake-scrim"
        initial={{ opacity: swap ? 1 : 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: swap ? 1 : 0 }}
        transition={{ duration: 0.25 }}
        onClick={onClose}
        tabIndex={-1}
      />
      <motion.section
        ref={panel}
        className="glass keepsake"
        role="dialog"
        aria-modal="true"
        aria-label="Keepsake"
        initial={swap ? { y: 0, opacity: 0 } : { y: "105%", opacity: 1 }}
        animate={{ y: 0, opacity: 1 }}
        exit={swap ? { y: 0, opacity: 0 } : { y: "105%", opacity: 1 }}
        transition={swap ? { duration: 0.18, ease: "easeOut" } : { duration: 0.44, ease: [0.32, 0.72, 0, 1] }}
        style={{ willChange: "transform" }}
      >
        <div className="grab" aria-hidden="true" />
        <div className="sheet-head">
          <h2>Keepsake</h2>
          <button className="close" aria-label="Close keepsake" onClick={onClose}><X size={17} /></button>
        </div>
        <p className="lede">Take this sheet with you.</p>

        <fieldset>
          <legend>Format</legend>
          <Options label="Format" value={format}>
            {FORMAT_OPTIONS.map(o => (
              <button key={o.id} role="radio" aria-checked={format === o.id} onClick={() => setFormat(o.id)}>{o.label}</button>
            ))}
          </Options>
        </fieldset>

        {image && (
          <>
            <fieldset>
              <legend>Size</legend>
              <Options label="Size" value={size}>
                {Object.entries(FORMATS).map(([id, f]) => (
                  <button key={id} role="radio" aria-checked={size === id} onClick={() => setSize(id)}>
                    {f.label}<small>{f.detail}</small>
                  </button>
                ))}
              </Options>
            </fieldset>

            {choose && (
              <fieldset>
                <legend>Pages <span className="pages-count">{picked.length} of {total}</span></legend>
                <div className="page-picker" role="group" aria-label="Pages to save">
                  {sheet.map((_, i) => {
                    const on = picked.includes(i);
                    return (
                      <button
                        key={i}
                        type="button"
                        role="checkbox"
                        aria-checked={on}
                        className={on ? "on" : ""}
                        onClick={() => toggle(i)}
                      >
                        {i + 1}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    className="page-all"
                    onClick={() => setPicked(picked.length === total ? [] : sheet.map((_, i) => i))}
                  >
                    {picked.length === total ? "None" : "All"}
                  </button>
                </div>
              </fieldset>
            )}

            <label className="toggle">
              <span>
                Include carriage
                <small>The typewriter, under the last line</small>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={carriage}
                onChange={e => setCarriage(e.target.checked)}
              />
            </label>
          </>
        )}

        <button className="go" onClick={() => !busy && make()} aria-disabled={busy || blank || nothingPicked} disabled={blank || nothingPicked}>
          <Download size={16} />
          {busy ? "Preparing…" : `Save ${format.toUpperCase()}${choose && image && picked.length !== total ? ` · ${picked.length} of ${total}` : ""}`}
        </button>

        {blank && <p className="note">This sheet is blank. Type something first.</p>}
        {message && (
          <p className={`note ${message.kind === "error" ? "error" : ""}`} role={message.kind === "error" ? "alert" : "status"}>
            {message.text}
          </p>
        )}
      </motion.section>
    </>
  );
}
