import Dexie from "dexie";

export const db = new Dexie("platen");

db.version(1).stores({
  notes: "id, updatedAt, createdAt, deletedAt, dividerId",
  dividers: "id, order"
});

export const uid = () =>
  (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);

export const BACKUP_VERSION = 1;

export async function exportBackup() {
  const [notes, dividers] = await Promise.all([db.notes.toArray(), db.dividers.toArray()]);
  return { app: "platen-web", version: BACKUP_VERSION, exportedAt: Date.now(), notes, dividers };
}

function validNote(n) {
  return n && typeof n.id === "string" && typeof n.body === "string" &&
    Number.isFinite(n.createdAt) && Number.isFinite(n.updatedAt);
}

/** Merge a backup without overwriting: conflicting ids are imported as copies. */
export async function importBackup(data) {
  if (!data || data.app !== "platen-web" || !Array.isArray(data.notes)) {
    throw new Error("This file is not a Platen backup.");
  }
  if (data.version > BACKUP_VERSION) throw new Error("This backup is from a newer version.");

  const notes = data.notes.filter(validNote);
  const dividers = (data.dividers ?? []).filter(d => d && typeof d.id === "string" && typeof d.name === "string");

  let added = 0;
  await db.transaction("rw", db.notes, db.dividers, async () => {
    const dividerMap = new Map();
    for (const divider of dividers) {
      const exists = await db.dividers.get(divider.id);
      const id = exists ? uid() : divider.id;
      dividerMap.set(divider.id, id);
      await db.dividers.add({ id, name: divider.name.slice(0, 60), order: divider.order ?? Date.now() });
    }
    for (const note of notes) {
      const exists = await db.notes.get(note.id);
      await db.notes.add({
        id: exists ? uid() : note.id,
        title: String(note.title ?? "").slice(0, 120),
        body: note.body.slice(0, 20000),
        dividerId: note.dividerId ? dividerMap.get(note.dividerId) ?? null : null,
        bookmark: note.bookmark ?? null,
        createdAt: note.createdAt,
        updatedAt: note.updatedAt,
        deletedAt: note.deletedAt ?? null
      });
      added += 1;
    }
  });
  return { added, skipped: data.notes.length - notes.length };
}
