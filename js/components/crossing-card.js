// The tooltip's content for one show: both titles, the wait, where and when
// it opened, who produced it, later productions, and the sources.

import { formatDate } from "../data/dates.js";
import { lagOf, originOf, NOW_YEAR } from "../data/crossings.js";
import { UI } from "../copy/ui-words.js";
import { escapeHtml as esc } from "../lib/format.js";

function row(label, value) {
  const v = value ? esc(value) : `<span class="tt-missing">${esc(UI.tooltip[4])}</span>`;
  return `<dt>${esc(label)}</dt><dd>${v}</dd>`;
}

// Fill "…" placeholders in a label, in order, with bold values.
function fill(template, ...values) {
  let i = 0;
  return esc(template).replace(/…/g, () => (i < values.length ? `<strong>${esc(values[i++])}</strong>` : "…"));
}

export function crossingCard(c, basis) {
  const T = UI.tooltip;
  const lag = lagOf(c, basis);
  const startYear = originOf(c, basis);

  let waitLabel = T[5];
  if (basis === "first_staged") waitLabel = waitLabel.replace("origin", "first staging");
  if (lag === 1) waitLabel = waitLabel.replace(/^years\b/, "year");

  const wait = c.status === "opened"
    ? `<p class="tt-wait"><strong>${lag}</strong> ${esc(waitLabel)}</p>`
    : `<p class="tt-wait tt-ghost">${fill(T[6], formatDate(c.announced), NOW_YEAR - startYear)}</p>`;

  const sources = c.sources
    .map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`)
    .join("");

  const later = c.later.length
    ? `<p class="tt-later">${esc(T[7])}: ${c.later.map((p) => esc(p.opened ? p.opened.slice(0, 4) : "—")).join(", ")}</p>`
    : "";

  return `
    <button class="tt-close" type="button" aria-label="Close">×</button>
    <p class="tt-kicker">${esc(c.venue)}, ${startYear}</p>
    <h3 class="tt-title">${esc(c.title)}</h3>
    <p class="tt-pt">${esc(c.titlePt)}</p>
    ${wait}
    <dl>
      ${c.status === "opened" ? row(T[0], formatDate(c.opened)) : ""}
      ${row(T[1], c.city === "Unknown" ? null : c.city)}
      ${row(T[2], c.theatre)}
      ${row(T[3], c.producer)}
    </dl>
    ${later}
    <ul class="tt-sources">${sources}</ul>
    <p class="tt-hint">${esc(T[8])}</p>`;
}
