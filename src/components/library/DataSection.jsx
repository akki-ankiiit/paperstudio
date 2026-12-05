import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { exportBackup, importBackup } from "../../database/db";
import { useNotes } from "../../store/notes";

export default function DataSection() {
  const input = useRef(null);
  const [message, setMessage] = useState(null); // { kind, text }

  async function backUp() {
    try {
      useNotes.getState().flush();
      const data = await exportBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const day = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = `paper-studio-backup-${day}.json`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setMessage({ kind: "ok", text: `Backed up ${data.notes.length} ${data.notes.length === 1 ? "note" : "notes"}.` });
    } catch (error) {
      setMessage({ kind: "error", text: `Backup failed: ${error?.message ?? error}` });
    }
  }

  async function restore(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      let data;
      try {
        data = JSON.parse(await file.text());
      } catch {
        throw new Error("This file is not valid JSON.");
      }
      const { added, skipped } = await importBackup(data);
      await useNotes.getState().reload();
      setMessage({
        kind: "ok",
        text: `Added ${added} ${added === 1 ? "note" : "notes"}${skipped ? `, skipped ${skipped}` : ""}. Nothing was overwritten.`
      });
    } catch (error) {
      setMessage({ kind: "error", text: error?.message ?? String(error) });
    }
  }

  return (
    <section className="box-data" aria-label="Data">
      <h3>Keep a copy</h3>
      <div className="box-data-actions">
        <button type="button" onClick={backUp}><Download size={14} /> Back up</button>
        <button type="button" onClick={() => input.current?.click()}><Upload size={14} /> Restore</button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          hidden
          aria-label="Choose a backup file"
          onChange={restore}
        />
      </div>
      <p className="box-data-note">Restoring only adds notes. Nothing already in the box is replaced.</p>
      {message && (
        <p className={`box-data-message ${message.kind}`} role={message.kind === "error" ? "alert" : "status"}>
          {message.text}
        </p>
      )}
    </section>
  );
}
