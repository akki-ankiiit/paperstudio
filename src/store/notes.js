import { create } from "zustand";
import { db, uid } from "../database/db";

const SAVE_DELAY = 400;
const LAST_KEY = "platen-last-note";

let timer = null;
let pending = null;

const blank = () => ({
  id: uid(),
  title: "",
  body: "",
  dividerId: null,
  bookmark: null,
  createdAt: Date.now(),
  updatedAt: Date.now(),
  deletedAt: null
});

export const titleOf = note =>
  note.title?.trim() || note.body.trim().split("\n")[0].slice(0, 48) || "Untitled";

export const useNotes = create((setState, getState) => ({
  ready: false,
  notes: [],
  dividers: [],
  activeId: null,
  status: "idle", // idle | saving | saved | error
  error: null,

  async init() {
    try {
      let [notes, dividers] = await Promise.all([db.notes.toArray(), db.dividers.toArray()]);

      if (!notes.length) {
        let legacy = "";
        try { legacy = JSON.parse(localStorage.getItem("paper-writing") ?? '""'); } catch { /* none */ }
        const first = { ...blank(), body: legacy || "A little room for wonder.\n\n" };
        await db.notes.add(first);
        notes = [first];
      }

      const live = notes.filter(n => !n.deletedAt).sort((a, b) => b.updatedAt - a.updatedAt);
      const last = localStorage.getItem(LAST_KEY);
      const activeId = live.find(n => n.id === last)?.id ?? live[0]?.id ?? null;

      setState({ ready: true, notes, dividers: dividers.sort((a, b) => a.order - b.order), activeId });
      if (!activeId) await getState().create();
    } catch (error) {
      setState({ ready: true, status: "error", error: String(error?.message ?? error) });
    }
  },

  active() {
    const { notes, activeId } = getState();
    return notes.find(n => n.id === activeId) ?? null;
  },

  open(id) {
    getState().flush();
    localStorage.setItem(LAST_KEY, id);
    setState({ activeId: id });
  },

  async create(fields = {}) {
    getState().flush();
    const note = { ...blank(), ...fields };
    setState(state => ({ notes: [...state.notes, note], activeId: note.id }));
    localStorage.setItem(LAST_KEY, note.id);
    await getState().persist(note);
    return note;
  },

  setBody(body) {
    const { activeId } = getState();
    if (!activeId) return;
    getState().update(activeId, { body }, { debounce: true });
  },

  update(id, patch, { debounce = false } = {}) {
    let next = null;
    setState(state => ({
      notes: state.notes.map(n => {
        if (n.id !== id) return n;
        next = { ...n, ...patch, updatedAt: Date.now() };
        return next;
      })
    }));
    if (!next) return;

    if (debounce) {
      pending = next;
      setState({ status: "saving" });
      clearTimeout(timer);
      timer = setTimeout(() => getState().flush(), SAVE_DELAY);
    } else {
      getState().persist(next);
    }
  },

  flush() {
    clearTimeout(timer);
    if (pending) {
      const note = pending;
      pending = null;
      getState().persist(note);
    }
  },

  async persist(note) {
    setState({ status: "saving" });
    try {
      await db.notes.put(note);
      if (!pending) setState({ status: "saved", error: null });
    } catch (error) {
      setState({ status: "error", error: String(error?.message ?? error) });
    }
  },

  rename(id, title) { getState().update(id, { title }); },
  bookmark(id, bookmark) { getState().update(id, { bookmark }); },
  move(id, dividerId) { getState().update(id, { dividerId }); },

  async duplicate(id) {
    const source = getState().notes.find(n => n.id === id);
    if (!source) return;
    return getState().create({
      title: source.title ? `${source.title} (copy)` : "",
      body: source.body,
      dividerId: source.dividerId,
      bookmark: source.bookmark
    });
  },

  async trash(id) {
    getState().update(id, { deletedAt: Date.now() });
    const { activeId, notes } = getState();
    if (activeId === id) {
      const next = notes.filter(n => !n.deletedAt).sort((a, b) => b.updatedAt - a.updatedAt)[0];
      if (next) getState().open(next.id);
      else await getState().create();
    }
  },

  restore(id) { getState().update(id, { deletedAt: null }); },

  async purge(id) {
    setState(state => ({ notes: state.notes.filter(n => n.id !== id) }));
    try { await db.notes.delete(id); } catch (error) {
      setState({ status: "error", error: String(error?.message ?? error) });
    }
  },

  async addDivider(name) {
    const divider = { id: uid(), name: name.trim().slice(0, 60) || "Untitled", order: Date.now() };
    setState(state => ({ dividers: [...state.dividers, divider] }));
    await db.dividers.add(divider);
    return divider;
  },

  async renameDivider(id, name) {
    setState(state => ({ dividers: state.dividers.map(d => d.id === id ? { ...d, name } : d) }));
    await db.dividers.update(id, { name });
  },

  /** Deleting a divider keeps its notes; they return to "All notes". */
  async removeDivider(id) {
    const affected = getState().notes.filter(n => n.dividerId === id);
    affected.forEach(n => getState().update(n.id, { dividerId: null }));
    setState(state => ({ dividers: state.dividers.filter(d => d.id !== id) }));
    await db.dividers.delete(id);
  },

  async reload() {
    const [notes, dividers] = await Promise.all([db.notes.toArray(), db.dividers.toArray()]);
    setState({ notes, dividers: dividers.sort((a, b) => a.order - b.order) });
  }
}));

if (typeof window !== "undefined") {
  const flush = () => useNotes.getState().flush();
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
}
