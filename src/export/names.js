export function safeName(title) {
  const cleaned = String(title ?? "")
    .normalize("NFC")
    .replace(/[\\/:*?"<>|\p{Cc}]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "")
    .slice(0, 60);
  return cleaned || "paper-studio-note";
}
