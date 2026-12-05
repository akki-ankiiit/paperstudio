export function slipPreview(note) {
  const lines = note.body.split("\n");
  if (!note.title?.trim()) {
    const at = lines.findIndex(l => l.trim());
    if (at >= 0) lines.splice(0, at + 1);
  }
  return lines.join("\n").trim().split("\n").filter(l => l.trim()).slice(0, 3).join("\n");
}
