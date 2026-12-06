// One tooltip for every view. Hover previews it; click or tap pins it so the
// source links can be clicked. Escape or the close button unpins it.

import { formatDate, lagOf, NOW_YEAR } from "./data.js";
import { state } from "./filters.js";

const el = document.getElementById("tooltip");
let pinned = false;
let onUnpin = null;

function esc(s) {
  return String(s ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
}

function row(label, value) {
  const v = value ? esc(value) : '<span class="tt-missing">not recorded</span>';
  return `<dt>${label}</dt><dd>${v}</dd>`;
}

export function crossingHtml(c) {
  const lag = lagOf(c, state.basis);
  const basisLabel = state.basis === "first_staged" ? "first staging" : "origin";
  const startYear = state.basis === "first_staged" ? c.firstStagedYear : c.originYear;

  const wait = c.status === "opened"
    ? `<p class="tt-wait"><strong>${lag}</strong> ${lag === 1 ? "year" : "years"} from ${basisLabel} to Brazil</p>`
    : `<p class="tt-wait tt-ghost">Announced ${esc(formatDate(c.announced))}, never opened.<br>Waiting <strong>${NOW_YEAR - startYear}</strong> years so far</p>`;

  const sources = c.sources
    .map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`)
    .join("");

  const later = c.later.length
    ? `<p class="tt-later">Later Brazilian productions: ${c.later
        .map((p) => (p.opened ? p.opened.slice(0, 4) : "announced, not opened"))
        .map(esc)
        .join(", ")}</p>`
    : "";

  return `
    <button class="tt-close" type="button" aria-label="Close">×</button>
    <p class="tt-kicker">${esc(c.venue)}, ${startYear}</p>
    <h3 class="tt-title">${esc(c.title)}</h3>
    <p class="tt-pt">${esc(c.titlePt)}</p>
    ${wait}
    <dl>
      ${c.status === "opened" ? row("Opened", formatDate(c.opened)) : ""}
      ${row("City", c.city === "Unknown" ? null : c.city)}
      ${row("Theatre", c.theatre)}
      ${row("Producer", c.producer)}
    </dl>
    ${later}
    <ul class="tt-sources">${sources}</ul>
    <p class="tt-hint">Click to pin and open sources</p>`;
}

function place(x, y) {
  const pad = 14;
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  let left = x + pad;
  let top = y + pad;
  if (left + w > window.innerWidth - 8) left = x - w - pad;
  if (left < 8) left = 8;
  if (top + h > window.innerHeight - 8) top = Math.max(8, y - h - pad);
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
}

export function showTooltip(html, x, y) {
  if (pinned) return;
  el.innerHTML = html;
  el.hidden = false;
  el.classList.remove("is-pinned");
  place(x, y);
}

export function pinTooltip(html, x, y, unpinCallback) {
  pinned = false;
  showTooltip(html, x, y);
  pinned = true;
  onUnpin = unpinCallback;
  el.classList.add("is-pinned");
  el.querySelector(".tt-close").addEventListener("click", hideTooltip, { once: true });
}

export function hideTooltip(force = true) {
  if (pinned && !force) return;
  pinned = false;
  el.hidden = true;
  if (onUnpin) {
    const cb = onUnpin;
    onUnpin = null;
    cb();
  }
}

export function isPinned() {
  return pinned;
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") hideTooltip();
});
