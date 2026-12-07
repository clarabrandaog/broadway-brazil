// The colour key used by the story and the explorer: one row per venue with a
// mark in its colour, its name and how many of its shows are in view.
// Pointing at a row picks out that venue's shows in the chart; a click holds it.
// Labels come from the Legend list in copy.md (UI.legend); text stays in ink.
//
// renderVenueKey(el, { swatch, onFocus, after }) -> { update(counts), focused() }
//   swatch   "arc" (the story) or "line" (the explorer), to match the chart's marks
//   onFocus  called with a venue key, or null, as the reader points and clicks
//   after    extra HTML after the rows (the explorer's mark keys)

import { UI } from "../copy/ui-words.js";
import { escapeHtml } from "../lib/format.js";

const VENUES = [
  { key: "broadway", label: 0 },
  { key: "off-broadway", label: 1 },
  { key: "west", label: 2 },
];

const SWATCHES = {
  arc: '<svg width="26" height="14" viewBox="0 0 26 14" aria-hidden="true"><path class="key-arc" d="M2,12 C2,1 24,1 24,12"/></svg>',
  line: '<svg width="26" height="14" viewBox="0 0 26 14" aria-hidden="true"><path class="key-arc" d="M4,2 L22,12"/></svg>',
};

export function renderVenueKey(el, { swatch = "arc", onFocus = () => {}, after = "" } = {}) {
  el.innerHTML = VENUES.map((v) => `
    <button type="button" class="key-row venue-${v.key}" data-venue="${v.key}" aria-pressed="false">
      ${SWATCHES[swatch]}
      <span class="key-name">${escapeHtml(UI.legend[v.label])}</span>
      <span class="key-count"></span>
    </button>`).join("") + after;
  const rows = [...el.querySelectorAll(".key-row")];
  let pinned = null;
  let current = null;
  const focus = (key) => {
    current = key;
    rows.forEach((r) => r.classList.toggle("is-dim", !!key && r.dataset.venue !== key));
    onFocus(key);
  };
  rows.forEach((r) => {
    r.addEventListener("pointerenter", () => focus(r.dataset.venue));
    r.addEventListener("pointerleave", () => focus(pinned));
    r.addEventListener("click", () => {
      pinned = pinned === r.dataset.venue ? null : r.dataset.venue;
      rows.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.venue === pinned)));
      focus(pinned);
    });
  });
  return {
    // counts: { broadway: { lit }, ... } or { broadway: n, ... }
    update(counts) {
      rows.forEach((r) => {
        const v = counts[r.dataset.venue];
        const n = typeof v === "number" ? v : v?.lit || 0;
        r.querySelector(".key-count").textContent = n;
        r.classList.toggle("is-empty", n === 0);
      });
    },
    focused: () => current,
  };
}
