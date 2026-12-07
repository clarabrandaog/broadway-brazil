// The story's colour key, under the chart: one row per venue with an arc in
// its colour, its name and how many of its shows the current step lights.
// Pointing at a row picks out that venue's shows in the chart; a click holds it.
// Labels come from the Legend list in copy.md (UI.legend); text stays in ink.

import { UI } from "../../copy/ui-words.js";
import { escapeHtml } from "../../lib/format.js";

const VENUES = [
  { key: "broadway", label: 0 },
  { key: "off-broadway", label: 1 },
  { key: "west", label: 2 },
];

// Fills `el`; returns { update(counts) }, so each step can pass
// { broadway: { shown, lit }, ... } from the chart.
export function renderStoryLegend(el, { onFocus = () => {} } = {}) {
  el.innerHTML = VENUES.map((v) => `
    <button type="button" class="key-row venue-${v.key}" data-venue="${v.key}" aria-pressed="false">
      <svg width="26" height="14" viewBox="0 0 26 14" aria-hidden="true"><path class="key-arc" d="M2,12 C2,1 24,1 24,12"/></svg>
      <span class="key-name">${escapeHtml(UI.legend[v.label])}</span>
      <span class="key-count"></span>
    </button>`).join("");
  const rows = [...el.querySelectorAll(".key-row")];
  let pinned = null;
  const focus = (key) => {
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
    update(counts) {
      rows.forEach((r) => {
        const n = counts[r.dataset.venue] || { lit: 0 };
        r.querySelector(".key-count").textContent = n.lit;
        r.classList.toggle("is-empty", n.lit === 0);
      });
    },
  };
}
