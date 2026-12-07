// Parses copy.md into sections found by heading path, e.g.
// "Explore it yourself > Tab: The lag > Caveat".

import { inline, blocks, blocksToHtml } from "./markdown.js";

export function parseCopy(md) {
  const clean = md.replace(/<!--[\s\S]*?-->/g, "").replace(/[⟨⟩]/g, "");
  const nodes = new Map();
  const order = [];
  const stack = [];
  let cur = null;
  for (const line of clean.split(/\r?\n/)) {
    const h = /^(#{1,3})\s+(.+?)\s*$/.exec(line);
    if (h) {
      const level = h[1].length;
      stack.length = level - 1;
      stack[level - 1] = h[2];
      cur = { key: stack.filter(Boolean).join(" > "), title: h[2], level, lines: [] };
      nodes.set(cur.key, cur);
      order.push(cur);
    } else if (cur && !/^-{3,}\s*$/.test(line)) {
      cur.lines.push(line);
    }
  }

  // Exact path first; otherwise the one heading whose path ends with it, so
  // "Opening" finds "Page title > Opening".
  const get = (key) => {
    if (nodes.has(key)) return nodes.get(key);
    const hits = order.filter((n) => n.key.endsWith(` > ${key}`));
    return hits.length === 1 ? hits[0] : undefined;
  };
  const first = (key) => {
    const n = get(key);
    return n ? blocks(n.lines)[0] ?? null : undefined;
  };

  const copy = {
    has: (key) => !!get(key),
    // The whole section as HTML. `skip` drops matching lines (such as "Chart:" notes).
    html(key, { skip } = {}) {
      const n = get(key);
      if (!n) return null;
      return blocksToHtml(blocks(skip ? n.lines.filter((l) => !skip.test(l.trim())) : n.lines));
    },
    // The first paragraph as inline HTML, for titles and labels.
    line(key) {
      const b = first(key);
      return b ? inline(b.type === "list" ? b.items[0] : b.text) : null;
    },
    // The first paragraph as plain text, for the browser tab title.
    plain(key) {
      const b = first(key);
      return b ? (b.type === "list" ? b.items[0] : b.text).replace(/[*[\]]/g, "").replace(/\(https?:[^)]+\)/g, "") : null;
    },
    // The section's first list, as an array of strings.
    list(key) {
      const n = get(key);
      if (!n) return null;
      const b = blocks(n.lines).find((x) => x.type === "list");
      return b ? b.items : null;
    },
    // Story steps, in file order: [{ n, title, html, parent }], from any
    // section whose sub-headings read "Step N: ...".
    steps() {
      return order
        .filter((x) => x.level === 3)
        .map((x) => {
          const m = /^Step\s+(\d+)\s*:?\s*(.*)$/i.exec(x.title);
          const parent = x.key.slice(0, x.key.lastIndexOf(" > "));
          return m ? { n: +m[1], title: m[2], html: copy.html(x.key, { skip: /^Chart:/i }), parent } : null;
        })
        .filter(Boolean);
    },
  };
  return copy;
}
