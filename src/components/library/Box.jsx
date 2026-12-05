import { useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { X, Search, Trash2, ArrowLeft, Plus, RotateCcw } from "lucide-react";
import { useNotes, titleOf } from "../../store/notes";
import { useSettings, PAPERS, INKS, TYPEFACES } from "../../store/settings";
import useDialog from "../../hooks/useDialog";
import NoteSlip from "./NoteSlip";
import { slipPreview } from "./preview";
import DividerTabs from "./DividerTabs";
import DataSection from "./DataSection";
import Confirm from "./Confirm";
import useLiquidGlass from "../../hooks/useLiquidGlass";
import "../../styles/library.css";
import "../../styles/box-glass.css";
import "../../styles/centre-weight.css";
import "../../styles/soft-type.css";
import "../../styles/box-redesign.css";
import "../../styles/align-fix.css";
import "../../styles/dark-modal.css";
import "../../styles/light-modal.css";

const SORTS = [
  { id: "recent", label: "Recent" },
  { id: "oldest", label: "Oldest" },
  { id: "title", label: "Title" }
];

const fold = value => String(value ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function groupByMonth(notes, sort) {
  if (sort === "title") return [{ key: "all", label: null, notes }];
  const groups = [];
  for (const note of notes) {
    const date = new Date(note.updatedAt);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    let group = groups[groups.length - 1];
    if (group?.key !== key) {
      group = { key, label: date.toLocaleDateString(undefined, { month: "long", year: "numeric" }), notes: [] };
      groups.push(group);
    }
    group.notes.push(note);
  }
  return groups;
}

function Empty({ children }) {
  return <p className="box-empty">{children}</p>;
}

export default function Box({ onClose, onSheet, returnRef, editorRef }) {
  const notes = useNotes(s => s.notes);
  const dividers = useNotes(s => s.dividers);
  const activeId = useNotes(s => s.activeId);
  const stock = useSettings(s => s.paper.stock);
  const typeface = useSettings(s => s.paper.typeface);
  const tone = useSettings(s => s.ink.tone);
  const reduced = useReducedMotion();

  const panel = useRef(null);
  const [view, setView] = useState("box"); // box | trash
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [divider, setDivider] = useState(null);
  const [confirm, setConfirm] = useState(null);

  useDialog(panel, { onClose, returnRef });
  useLiquidGlass(panel, {
    refract: !matchMedia("(pointer: coarse)").matches,
    thickness: 20,
    distance: 9,
    delay: 500
  });

  const live = useMemo(() => notes.filter(n => !n.deletedAt), [notes]);
  const trashed = useMemo(
    () => notes.filter(n => n.deletedAt).sort((a, b) => b.deletedAt - a.deletedAt),
    [notes]
  );

  const counts = useMemo(() => {
    const out = { all: live.length };
    for (const n of live) if (n.dividerId) out[n.dividerId] = (out[n.dividerId] ?? 0) + 1;
    return out;
  }, [live]);

  const activeDivider = dividers.some(d => d.id === divider) ? divider : null;

  const shown = useMemo(() => {
    const q = fold(query.trim());
    let list = live.filter(n => !activeDivider || n.dividerId === activeDivider);
    if (q) list = list.filter(n => fold(titleOf(n)).includes(q) || fold(n.title).includes(q) || fold(n.body).includes(q));
    const sorted = [...list];
    if (sort === "recent") sorted.sort((a, b) => b.updatedAt - a.updatedAt);
    else if (sort === "oldest") sorted.sort((a, b) => a.updatedAt - b.updatedAt);
    else sorted.sort((a, b) => titleOf(a).localeCompare(titleOf(b), undefined, { sensitivity: "base" }));
    return sorted;
  }, [live, query, sort, activeDivider]);

  const groups = useMemo(() => groupByMonth(shown, sort), [shown, sort]);

  const store = useNotes.getState;

  function openNote(id) {
    store().open(id);
    returnRef.current = editorRef?.current ?? null;
    onSheet("open");
    onClose();
  }

  function newSheet() {
    store().create(activeDivider ? { dividerId: activeDivider } : {});
    returnRef.current = editorRef?.current ?? null;
    onSheet("new");
    onClose();
  }

  const actionsFor = note => ({
    open: () => openNote(note.id),
    rename: () => {},
    duplicate: () => store().duplicate(note.id),
    move: dividerId => store().move(note.id, dividerId),
    bookmark: key => store().bookmark(note.id, key),
    trash: () => store().trash(note.id)
  });

  const swatch = { "--slip-paper": (PAPERS[stock] ?? PAPERS.original).color, "--slip-ink": (INKS[tone] ?? INKS.carbon).color };
  const slipFace = (TYPEFACES[typeface] ?? TYPEFACES["special-elite"]).family;

  return (
    <motion.section
      className="box-panel"
      role="dialog"
      aria-modal="true"
      aria-label="The box"
      ref={panel}
      style={{ ...swatch, "--slip-face": slipFace }}
      initial={{ x: reduced ? 0 : "-100%", opacity: reduced ? 0 : 1 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: reduced ? 0 : "-100%", opacity: reduced ? 0 : 1 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="box-grain" aria-hidden="true" />

      <header className="box-head">
        {view === "trash" ? (
          <button className="box-icon" aria-label="Back to the box" onClick={() => setView("box")}>
            <ArrowLeft size={18} />
          </button>
        ) : (
          <button className="box-icon" aria-label="Close the box" onClick={onClose}>
            <X size={18} />
          </button>
        )}
        <div className="box-title">
          <h2>{view === "trash" ? "Recently deleted" : "The box"}</h2>
          <p>
            {view === "trash"
              ? `${trashed.length} ${trashed.length === 1 ? "sheet" : "sheets"}`
              : `${live.length} ${live.length === 1 ? "sheet" : "sheets"} filed`}
          </p>
        </div>
        {view === "box" ? (
          <button className="box-icon" aria-label="Recently deleted" onClick={() => setView("trash")}>
            <Trash2 size={17} />
            {trashed.length > 0 && <span className="box-badge">{trashed.length}</span>}
          </button>
        ) : <span className="box-icon spacer" />}
      </header>

      <div className="box-scroll">
        {view === "box" ? (
          <>
            <div className="box-actions">
              <button className="new-sheet" onClick={newSheet}>
                <span className="new-sheet-plus" aria-hidden="true"><Plus size={18} strokeWidth={2.4} /></span>
                <span className="new-sheet-text">
                  <strong>New sheet</strong>
                  <small>{activeDivider ? "Added to this divider" : "Load a fresh page"}</small>
                </span>
              </button>
            </div>

            <div className="box-tools">
              <label className="box-search">
                <Search size={14} aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Search the box"
                  aria-label="Search notes"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                />
              </label>
              <div className="box-sort" role="group" aria-label="Sort notes">
                {SORTS.map(s => (
                  <button key={s.id} aria-pressed={sort === s.id} onClick={() => setSort(s.id)}>{s.label}</button>
                ))}
              </div>
            </div>

            <DividerTabs
              dividers={dividers}
              value={activeDivider}
              onChange={setDivider}
              counts={counts}
              onAskDelete={d => setConfirm({
                title: `Delete the divider “${d.name}”?`,
                message: "Its notes stay in the box and move to All.",
                confirmLabel: "Delete divider",
                run: () => { store().removeDivider(d.id); setDivider(null); }
              })}
            />

            {!live.length ? (
              <Empty>The box is empty. Load a fresh sheet.</Empty>
            ) : !shown.length ? (
              <Empty>
                {query.trim() ? <>Nothing in the box matches “{query.trim()}”.</> : "This divider is empty. File a sheet here from its menu."}
              </Empty>
            ) : (
              groups.map(group => (
                <section key={group.key} className="slip-group" aria-label={group.label ?? "Notes"}>
                  {group.label && <h3 className="month">{group.label}</h3>}
                  <ul className="slips">
                    {group.notes.map(note => (
                      <NoteSlip
                        key={note.id}
                        note={note}
                        dividers={dividers}
                        active={note.id === activeId}
                        actions={actionsFor(note)}
                      />
                    ))}
                  </ul>
                </section>
              ))
            )}

            <DataSection />
          </>
        ) : (
          <>
            {!trashed.length ? (
              <Empty>Nothing has been thrown away.</Empty>
            ) : (
              <>
                <p className="box-hint">Sheets stay here until you delete them for good.</p>
                <ul className="slips trash">
                  {trashed.map(note => (
                    <li key={note.id} className="slip deleted">
                      <div className="slip-face static">
                        <span className="slip-title">{titleOf(note)}</span>
                        {(slipPreview(note) || !note.body.trim()) && (
                          <span className={`slip-body${slipPreview(note) ? "" : " blank"}`}>{slipPreview(note) || "Blank sheet"}</span>
                        )}
                        <span className="slip-date">
                          Deleted {new Date(note.deletedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                        </span>
                      </div>
                      <div className="slip-trash-actions">
                        <button onClick={() => store().restore(note.id)} aria-label={`Restore ${titleOf(note)}`}>
                          <RotateCcw size={13} /> Restore
                        </button>
                        <button
                          className="danger"
                          aria-label={`Delete ${titleOf(note)} forever`}
                          onClick={() => setConfirm({
                            title: "Delete this sheet forever?",
                            message: "This cannot be undone.",
                            confirmLabel: "Delete forever",
                            run: () => store().purge(note.id)
                          })}
                        >
                          <Trash2 size={13} /> Delete forever
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </div>

      {confirm && (
        <Confirm
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          onCancel={() => setConfirm(null)}
          onConfirm={() => { confirm.run(); setConfirm(null); }}
        />
      )}
    </motion.section>
  );
}
