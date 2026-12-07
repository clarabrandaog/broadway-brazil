// The small piece of Markdown copy.md uses: paragraphs, "- " lists,
// *italics*, **bold** and [links](url).

import { escapeHtml } from "../lib/format.js";

export function inline(s) {
  return escapeHtml(s)
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
}

// Lines -> [{ type: "p", text } | { type: "list", items }], split on blank lines.
export function blocks(lines) {
  const out = [];
  let buf = [];
  const flush = () => {
    if (!buf.length) return;
    if (buf.every((l) => /^\s*-\s+/.test(l))) {
      out.push({ type: "list", items: buf.map((l) => l.replace(/^\s*-\s+/, "")) });
    } else {
      out.push({ type: "p", text: buf.join(" ") });
    }
    buf = [];
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) flush();
    else buf.push(line);
  }
  flush();
  return out;
}

export function blocksToHtml(list) {
  return list
    .map((b) => (b.type === "list"
      ? `<ul>${b.items.map((i) => `<li>${inline(i)}</li>`).join("")}</ul>`
      : `<p>${inline(b.text)}</p>`))
    .join("");
}
