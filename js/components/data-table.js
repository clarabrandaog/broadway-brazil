// The data as a table, one row per show, in order of Brazilian opening.

import { formatDate } from "../data/dates.js";
import { lagOf, originOf } from "../data/crossings.js";
import { escapeHtml } from "../lib/format.js";

function cells(c, basis) {
  const lag = lagOf(c, basis);
  return [
    c.title,
    c.titlePt,
    `${c.venue}, ${originOf(c, basis)}`,
    c.status === "opened" ? formatDate(c.opened) : `Announced ${formatDate(c.announced)}, not opened`,
    c.city === "Unknown" ? "—" : c.city,
    c.producer || "—",
    lag === null ? "—" : lag,
  ];
}

export function renderDataTable(tbody, crossings, basis) {
  d3.select(tbody)
    .selectAll("tr")
    .data(crossings.slice().sort((a, b) => a.landing.t - b.landing.t), (c) => c.id)
    .join("tr")
    .html((c) => cells(c, basis).map((v) => `<td>${escapeHtml(v)}</td>`).join(""));
}
