// Explorer view 3: Who brings them. The same shows in rows, by producer or
// by city, placed along the years-waited scale. Shows still waiting sit in a
// column at the right.
// renderProducers(container, crossings, { basis, group }) -> { focus(predicate) }

import { lagOf } from "../data/crossings.js";
import { swarm } from "../lib/layout.js";
import { svgFrame } from "../components/svg-frame.js";
import { appendShowMark, markClass } from "../components/show-mark.js";
import { attachHover, pointFinder, focusHighlighter } from "../components/hover.js";
import { crossingCard } from "../components/crossing-card.js";

const UNKNOWN_PRODUCER = "Producer not recorded";
const OTHER_PRODUCERS = "Others, one show each";
const UNKNOWN_CITY = "City not recorded";
const MIN_FOR_MEDIAN = 3;

// Rows for the chosen grouping: [{ key, list, special }].
// A co-production appears in each partner's row.
export function buildRows(crossings, by) {
  const rows = new Map();
  const add = (key, c) => {
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push(c);
  };
  if (by === "city") {
    for (const c of crossings) add(c.city === "Unknown" ? UNKNOWN_CITY : c.city, c);
  } else {
    for (const c of crossings) {
      if (!c.producers.length) add(UNKNOWN_PRODUCER, c);
      else c.producers.forEach((p) => add(p, c));
    }
    // Fold producers with a single show into one row.
    const other = [];
    for (const [key, list] of rows) {
      if (key !== UNKNOWN_PRODUCER && list.length < 2) {
        other.push(...list);
        rows.delete(key);
      }
    }
    if (other.length) rows.set(OTHER_PRODUCERS, other);
  }
  // Named rows by size, then the folded row, then the unknown row last.
  const rank = (key) => (key === OTHER_PRODUCERS ? 1 : key === UNKNOWN_PRODUCER || key === UNKNOWN_CITY ? 2 : 0);
  return [...rows]
    .map(([key, list]) => ({ key, list, special: rank(key) > 0 }))
    .sort((a, b) => rank(a.key) - rank(b.key) || b.list.length - a.list.length || a.key.localeCompare(b.key));
}

// Trim a row label with an ellipsis until it fits; the full name goes in a <title>.
function fitLabel(textEl, d, maxWidth) {
  const name = d3.select(textEl).select(".row-name");
  let text = d.key;
  while (textEl.getComputedTextLength() > maxWidth && text.length > 4) {
    text = text.slice(0, -2);
    name.text(`${text.trimEnd()}…`);
  }
  if (text !== d.key) d3.select(textEl).append("title").text(d.key);
}

export function renderProducers(container, crossings, { basis = "origin", group = "producer" } = {}) {
  const width = container.clientWidth;
  const narrow = width < 600;
  const labelW = narrow ? 0 : Math.min(250, Math.round(width * 0.28));
  const ghostW = narrow ? 52 : 92;
  const r = 4.5;
  const m = { top: 40, right: ghostW + 10, bottom: 30, left: labelW + (narrow ? 34 : 12) };
  const labelH = narrow ? 20 : 0; // on phones the row label sits above the strip

  const rows = buildRows(crossings, group);
  const maxLag = d3.max(crossings, (c) => lagOf(c, basis)) || 1;
  const x = d3.scaleLinear().domain([0, Math.ceil(maxLag / 10) * 10]).range([m.left, width - m.right]);
  const gx = width - ghostW / 2 - 4;

  // Lay out each row: swarm the opened marks; spread the few waiting ones in their column.
  let yCursor = m.top;
  for (const row of rows) {
    row.opened = row.list.filter((c) => c.status === "opened").map((c) => ({ c, x: x(lagOf(c, basis)), on: true }));
    row.ghosts = row.list.filter((c) => c.status === "announced").map((c) => ({ c, x: gx, on: true }));
    const h1 = swarm(row.opened, r);
    row.ghosts.forEach((g, i) => {
      g.x = gx + ((i % 3) - 1) * (r * 2 + 2);
      g.off = Math.floor(i / 3) * (r * 2 + 1);
    });
    const h2 = row.ghosts.length ? Math.floor((row.ghosts.length - 1) / 3) * (r * 2 + 1) : 0;
    const half = Math.max(h1, h2) + r + 6;
    row.y0 = yCursor;
    row.cy = yCursor + labelH + half;
    row.y1 = row.cy + half;
    yCursor = row.y1 + (narrow ? 6 : 2);
  }
  const height = yCursor + m.bottom;

  const svg = svgFrame(container, { width, height, label: `Each show's years waited, in rows by ${group}.` });

  // The one axis: years waited, along the top, with hairline gridlines.
  const ticks = x.ticks(narrow ? 4 : 8);
  const axis = svg.append("g");
  axis.selectAll("line").data(ticks).join("line")
    .attr("class", (t) => (t === 0 ? "baseline" : "gridline"))
    .attr("x1", (t) => x(t)).attr("x2", (t) => x(t)).attr("y1", m.top - 6).attr("y2", height - m.bottom);
  axis.selectAll("text").data(ticks).join("text")
    .attr("class", "tick-label").attr("x", (t) => x(t)).attr("y", m.top - 12).text((t) => t);
  svg.append("text").attr("class", "axis-title").attr("x", m.left).attr("y", m.top - 28)
    .text(basis === "first_staged" ? "Years waited since first staging" : "Years waited since the original run");
  svg.append("line").attr("class", "column-rule")
    .attr("x1", width - ghostW - 4).attr("x2", width - ghostW - 4).attr("y1", m.top - 6).attr("y2", height - m.bottom);
  svg.append("text").attr("class", "column-label").attr("x", gx).attr("y", m.top - 12).text(narrow ? "Waiting" : "Still waiting");

  // Rows: a rule under each, the name and count, and a tick at the typical wait.
  const rowG = svg.append("g").selectAll("g").data(rows).join("g").attr("class", (d) => `row${d.special ? " is-special" : ""}`);
  rowG.append("line").attr("class", "row-rule").attr("x1", 0).attr("x2", width).attr("y1", (d) => d.y1).attr("y2", (d) => d.y1);
  const label = rowG.append("text").attr("class", "row-label")
    .attr("x", 0)
    .attr("y", (d) => (narrow ? d.y0 + 14 : d.cy + 4));
  label.append("tspan").attr("class", "row-name").text((d) => d.key);
  const counts = label.append("tspan").attr("class", "row-count").attr("dx", 8).text((d) => d.list.length);
  if (!narrow) label.each(function (d) { fitLabel(this, d, labelW - 4); });
  const medians = rowG.append("line").attr("class", "row-median")
    .attr("y1", (d) => d.cy - (d.y1 - d.cy) + 4).attr("y2", (d) => d.y1 - 4);

  // Marks
  const pts = rows.flatMap((row) => [...row.opened, ...row.ghosts].map((d) => ({ ...d, y: row.cy + d.off })));
  const marks = svg.append("g").attr("class", "dots");
  const g = marks.selectAll("g").data(pts).join("g").attr("class", (d) => markClass(d.c, "dot"));
  g.each(function (d) {
    appendShowMark(d3.select(this), d.c, { cx: d.x, cy: d.y, exactR: r, ghostR: r - 0.5, yearWidth: 12, yearHeight: 8 });
  });

  // Hover: a co-production lights up in every row it sits in.
  const finder = pointFinder({ reach: (pointerType) => (narrow || pointerType === "touch" ? 22 : 14) });
  attachHover(svg, {
    box: { x: labelW, y: m.top - 10, width: width - labelW, height: height - m.top - m.bottom + 20 },
    find: finder.find,
    highlight: focusHighlighter(marks, g, { same: (a, b) => a.c === b.c, raise: false }),
    html: (d, full) => crossingCard(d.c, basis, { full }),
  });

  const api = {
    focus(pred) {
      pts.forEach((d) => (d.on = pred(d.c)));
      g.classed("is-off", (d) => !d.on);
      finder.set(pts.filter((d) => d.on));
      // Counts and typical waits follow the filters.
      for (const row of rows) {
        const lit = row.list.filter(pred);
        row.n = lit.length;
        const lags = lit.filter((c) => c.status === "opened").map((c) => lagOf(c, basis));
        row.median = lags.length >= MIN_FOR_MEDIAN ? d3.median(lags) : null;
      }
      counts.text((d) => (d.n === d.list.length ? d.n : `${d.n} of ${d.list.length}`));
      medians
        .attr("x1", (d) => (d.median === null ? -10 : x(d.median)))
        .attr("x2", (d) => (d.median === null ? -10 : x(d.median)))
        .attr("display", (d) => (d.median === null ? "none" : null));
      return api;
    },
  };
  return api;
}
