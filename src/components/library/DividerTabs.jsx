import { useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { useNotes } from "../../store/notes";

function InlineName({ initial = "", label, onCommit, onCancel }) {
  const [value, setValue] = useState(initial);
  const done = useRef(false);

  function commit() {
    if (done.current) return;
    done.current = true;
    if (value.trim()) onCommit(value.trim()); else onCancel();
  }

  return (
    <input
      autoFocus
      className="tab-input"
      aria-label={label}
      value={value}
      maxLength={60}
      onChange={e => setValue(e.target.value)}
      onFocus={e => e.target.select()}
      onBlur={commit}
      onKeyDown={e => {
        if (e.key === "Enter") commit();
        if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); done.current = true; onCancel(); }
      }}
    />
  );
}

export default function DividerTabs({ dividers, value, onChange, counts, onAskDelete }) {
  const [mode, setMode] = useState(null); // null | "new" | divider id being renamed
  const current = dividers.find(d => d.id === value);

  async function create(name) {
    const divider = await useNotes.getState().addDivider(name);
    setMode(null);
    onChange(divider.id);
  }

  return (
    <div className="dividers">
      <div className="tab-row" role="tablist" aria-label="Dividers">
        <button role="tab" aria-selected={value === null} className="tab" onClick={() => onChange(null)}>
          All <small>{counts.all}</small>
        </button>

        {dividers.map(d =>
          mode === d.id ? (
            <InlineName
              key={d.id}
              initial={d.name}
              label="Divider name"
              onCommit={name => { useNotes.getState().renameDivider(d.id, name); setMode(null); }}
              onCancel={() => setMode(null)}
            />
          ) : (
            <button
              key={d.id}
              role="tab"
              aria-selected={value === d.id}
              className="tab"
              onClick={() => onChange(d.id)}
            >
              <span className="tab-name">{d.name}</span> <small>{counts[d.id] ?? 0}</small>
            </button>
          )
        )}

        {mode === "new" ? (
          <InlineName label="New divider name" onCommit={create} onCancel={() => setMode(null)} />
        ) : (
          <button className="tab add" onClick={() => setMode("new")}>+ Divider</button>
        )}
      </div>

      {current && mode !== current.id && (
        <div className="divider-tools">
          <button onClick={() => setMode(current.id)} aria-label={`Rename divider ${current.name}`}>
            <Pencil size={12} /> Rename
          </button>
          <button onClick={() => onAskDelete(current)} aria-label={`Delete divider ${current.name}`}>
            <Trash2 size={12} /> Delete divider
          </button>
        </div>
      )}
    </div>
  );
}
