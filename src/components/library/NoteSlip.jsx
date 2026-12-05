import { useEffect, useRef, useState } from "react";
import { MoreHorizontal, Check } from "lucide-react";
import { titleOf } from "../../store/notes";
import { slipPreview } from "./preview";
import { Bookmark, BOOKMARKS, BOOKMARK_KEYS } from "./Bookmarks";

function SlipMenu({ note, dividers, onClose, actions }) {
  const ref = useRef(null);
  const [view, setView] = useState("main");

  useEffect(() => {
    ref.current?.querySelector("[role^='menuitem']")?.focus();
  }, [view]);

  useEffect(() => {
    function away(event) {
      if (!ref.current?.contains(event.target) && !event.target.closest?.(".slip-menu-button")) onClose(false);
    }
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [onClose]);

  function onKey(event) {
    const items = [...ref.current.querySelectorAll("[role^='menuitem']")];
    const at = items.indexOf(document.activeElement);
    if (event.key === "ArrowDown") { event.preventDefault(); items[(at + 1) % items.length]?.focus(); }
    else if (event.key === "ArrowUp") { event.preventDefault(); items[(at - 1 + items.length) % items.length]?.focus(); }
    else if (event.key === "Home") { event.preventDefault(); items[0]?.focus(); }
    else if (event.key === "End") { event.preventDefault(); items[items.length - 1]?.focus(); }
    else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (view === "main") onClose(true); else setView("main");
    } else if (event.key === "Tab") { event.preventDefault(); onClose(true); }
  }

  const run = fn => () => { fn(); onClose(true); };

  return (
    <div className="slip-menu" role="menu" aria-label={`Actions for ${titleOf(note)}`} ref={ref} onKeyDown={onKey}>
      {view === "main" && (
        <>
          <button role="menuitem" onClick={run(actions.open)}>Open</button>
          <button role="menuitem" onClick={run(actions.rename)}>Rename</button>
          <button role="menuitem" onClick={run(actions.duplicate)}>Duplicate</button>
          <button role="menuitem" aria-haspopup="menu" onClick={() => setView("move")}>Move to divider…</button>
          <button role="menuitem" aria-haspopup="menu" onClick={() => setView("bookmark")}>Bookmark…</button>
          <button role="menuitem" className="danger" onClick={run(actions.trash)}>Delete</button>
        </>
      )}
      {view === "move" && (
        <>
          <button role="menuitemradio" aria-checked={!note.dividerId} onClick={run(() => actions.move(null))}>
            All notes {!note.dividerId && <Check size={13} />}
          </button>
          {dividers.map(d => (
            <button key={d.id} role="menuitemradio" aria-checked={note.dividerId === d.id} onClick={run(() => actions.move(d.id))}>
              <span className="menu-ellipsis">{d.name}</span> {note.dividerId === d.id && <Check size={13} />}
            </button>
          ))}
          {!dividers.length && <p className="menu-hint">No dividers yet. Add one from the tab row.</p>}
          <button role="menuitem" className="quiet" onClick={() => setView("main")}>Back</button>
        </>
      )}
      {view === "bookmark" && (
        <>
          <div className="bookmark-choices">
            {BOOKMARK_KEYS.map(key => (
              <button
                key={key}
                role="menuitemradio"
                aria-checked={note.bookmark === key}
                aria-label={BOOKMARKS[key].label}
                title={BOOKMARKS[key].label}
                className={note.bookmark === key ? "chosen" : ""}
                onClick={run(() => actions.bookmark(key))}
              >
                <Bookmark name={key} size={44} />
              </button>
            ))}
          </div>
          <button role="menuitem" onClick={run(() => actions.bookmark(null))}>No bookmark</button>
          <button role="menuitem" className="quiet" onClick={() => setView("main")}>Back</button>
        </>
      )}
    </div>
  );
}

export default function NoteSlip({ note, dividers, active, actions }) {
  const [menu, setMenu] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState("");
  const menuButton = useRef(null);
  const settled = useRef(false);

  const preview = slipPreview(note);
  const date = new Date(note.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const divider = dividers.find(d => d.id === note.dividerId);

  function closeMenu(refocus) {
    setMenu(false);
    if (refocus) menuButton.current?.focus({ preventScroll: true });
  }

  function startRename() {
    setDraft(note.title ?? "");
    settled.current = false;
    setRenaming(true);
  }

  function commitRename() {
    if (settled.current) return;
    settled.current = true;
    actions.rename(draft.trim().slice(0, 120));
    setRenaming(false);
  }

  return (
    <li className={`slip${menu ? " raised" : ""}${active ? " current" : ""}`}>
      {note.bookmark && <Bookmark name={note.bookmark} size={50} className="slip-bookmark" />}

      {renaming ? (
        <div className="slip-face rename">
          <input
            autoFocus
            className="slip-rename"
            aria-label="Sheet title"
            value={draft}
            maxLength={120}
            placeholder="Title this sheet"
            onChange={e => setDraft(e.target.value)}
            onFocus={e => e.target.select()}
            onKeyDown={e => {
              if (e.key === "Enter") commitRename();
              if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); settled.current = true; setRenaming(false); }
            }}
            onBlur={commitRename}
          />
          <span className="slip-date">{date}</span>
        </div>
      ) : (
        <button className="slip-face" onClick={actions.open} aria-current={active ? "true" : undefined}>
          <span className="slip-title">{titleOf(note)}</span>
          {(preview || !note.body.trim()) && (
            <span className={`slip-body${preview ? "" : " blank"}`}>{preview || "Blank sheet"}</span>
          )}
          <span className="slip-date">
            {date}{divider ? ` · ${divider.name}` : ""}
          </span>
        </button>
      )}

      {!renaming && (
        <button
          ref={menuButton}
          className="slip-menu-button"
          aria-label={`Actions for ${titleOf(note)}`}
          aria-haspopup="menu"
          aria-expanded={menu}
          onClick={() => setMenu(v => !v)}
        >
          <MoreHorizontal size={16} />
        </button>
      )}

      {menu && (
        <SlipMenu
          note={note}
          dividers={dividers}
          onClose={closeMenu}
          actions={{ ...actions, rename: startRename }}
        />
      )}
    </li>
  );
}
