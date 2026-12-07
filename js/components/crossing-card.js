// The tooltip's content for one show: both titles, the wait, where and when
// it opened, who produced it, later productions, and the sources.

import { formatDate } from "../data/dates.js";
import { lagOf, originOf, NOW_YEAR } from "../data/crossings.js";
import { UI } from "../copy/ui-words.js";
import { escapeHtml as esc } from "../lib/format.js";
import { playbillFor } from "../config/images.js";

function row(label, value) {
  const v = value ? esc(value) : `<span class="tt-missing">${esc(UI.tooltip[4])}</span>`;
  return `<dt>${esc(label)}</dt><dd>${v}</dd>`;
}

// Fill "…" placeholders in a label, in order, with bold values.
function fill(template, ...values) {
  let i = 0;
  return esc(template).replace(/…/g, () => (i < values.length ? `<strong>${esc(values[i++])}</strong>` : "…"));
}

// Short names for the sites most sources come from; others show their domain.
const SITE_NAMES = {
  "abroadwayeaqui.com.br": "A Broadway é Aqui",
  "mcdb.musicalcast.com.br": "MCDb",
  "broadwayworld.com": "BroadwayWorld",
  "en.wikipedia.org": "Wikipedia",
};

function siteName(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return SITE_NAMES[host] || host;
  } catch {
    return null; // not a web address, e.g. "user-supplied poster"
  }
}

// Sources in one line: short site names, each a link. A site cited twice is numbered.
function sourcesLine(sources) {
  const seen = new Map();
  const items = sources.map((s) => {
    const name = siteName(s.url);
    if (!name) return `<span title="${esc(s.label)}">${esc(s.url || s.label)}</span>`;
    const n = (seen.get(name) || 0) + 1;
    seen.set(name, n);
    const text = n > 1 ? `${name} ${n}` : name;
    return `<a href="${esc(s.url)}" target="_blank" rel="noopener" title="${esc(s.label)}">${esc(text)}</a>`;
  });
  return items.length ? `<p class="tt-sources"><span>${esc(UI.tooltip[9])}:</span> ${items.join(" · ")}</p>` : "";
}

// Hover shows the short card: where it came from, both titles and the wait.
// Click pins the full card: dates, city, theatre, producer, later
// productions and the sources.
// playbill: true puts the show's playbill beside the titles (for the dot
// charts, where the marks don't show it), when the show has one.
export function crossingCard(c, basis, { full = false, playbill = false } = {}) {
  const T = UI.tooltip;
  const lag = lagOf(c, basis);
  const startYear = originOf(c, basis);

  let waitLabel = T[5];
  if (basis === "first_staged") waitLabel = waitLabel.replace("origin", "first staging");
  if (lag === 1) waitLabel = waitLabel.replace(/^years\b/, "year");

  const wait = c.status === "opened"
    ? `<p class="tt-wait"><strong>${lag}</strong> ${esc(waitLabel)}</p>`
    : `<p class="tt-wait tt-ghost">${fill(T[6], formatDate(c.announced), NOW_YEAR - startYear)}</p>`;

  const titles = `
    <p class="tt-kicker">${esc(c.venue)}, ${startYear}</p>
    <h3 class="tt-title">${esc(c.title)}</h3>
    <p class="tt-pt">${esc(c.titlePt)}</p>`;
  const src = playbill && playbillFor(c.id);
  // The image box has a fixed size, so the card doesn't change height as it loads.
  const head = src
    ? `<div class="tt-head"><img class="tt-playbill" src="${esc(src)}" alt=""><div>${titles}</div></div>${wait}`
    : `${titles}${wait}`;
  if (!full) return head;

  const later = c.later.length
    ? `<p class="tt-later">${esc(T[7])}: ${c.later.map((p) => esc(p.opened ? p.opened.slice(0, 4) : "—")).join(", ")}</p>`
    : "";

  return `
    <button class="tt-close" type="button" aria-label="Close">×</button>
    ${head}
    <dl>
      ${c.status === "opened" ? row(T[0], formatDate(c.opened)) : ""}
      ${row(T[1], c.city === "Unknown" ? null : c.city)}
      ${row(T[2], c.theatre)}
      ${row(T[3], c.producer)}
    </dl>
    ${later}
    ${sourcesLine(c.sources)}`;
}
