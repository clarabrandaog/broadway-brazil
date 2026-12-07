// A picture in a frame, or a labelled placeholder until the image exists.
// Used by the cover's playbills and the intro's corner pictures; each place
// styles and moves its cards through CSS variables.

import { escapeHtml } from "../lib/format.js";

// className: the card's classes; labelClass: the placeholder label's class.
// vars: CSS custom properties, e.g. { x: "12%", r: "6deg" } -> --x:12%;--r:6deg
// attrs: extra attributes, e.g. { "data-i": 2 }
export function pictureCard({ className, labelClass, folder = "", src, label, vars = {}, attrs = {}, eager = false }) {
  const style = Object.entries(vars).map(([k, v]) => `--${k}:${v}`).join(";");
  const extra = Object.entries(attrs).map(([k, v]) => ` ${k}="${escapeHtml(v)}"`).join("");
  const inner = src
    ? `<img src="${escapeHtml(folder + src)}" alt=""${eager ? ' loading="eager"' : ""}>`
    : `<span class="${labelClass}">${escapeHtml(label)}</span>`;
  return `<div class="${className}"${extra} style="${style}">${inner}</div>`;
}
