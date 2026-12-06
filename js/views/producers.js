// View 3: Who brings them. The same crossings in rows, by producer or by city,
// placed along the years-waited scale. Shows still waiting sit in a column.

import { lagOf } from "../data.js";
import { state, matches } from "../filters.js";
import { attachHover } from "../interact.js";

export const groupState = { by: "producer" };

const UNKNOWN_PRODUCER = "Producer not recorded";
const OTHER_PRODUCERS = "Others, one show each";
const UNKNOWN_CITY = "City not recorded";

// Rows for the chosen grouping. A co-production appears in each partner's row.
function buildRows(crossings) {
  const rows = new Map();
  const add = (key, c) => {
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push(c);
  };
  if (groupState.by === "city") {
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

// Stack marks that collide upward and downward from the row's centre line.
function swarm(items, r) {
  const placed = [];
  for (const it of items.sort((a, b) => a.x - b.x)) {
    let k = 0;
    let off = 0;
    for (; k < 40; k++) {
      off = k === 0 ? 0 : (k % 2 ? -1 : 1) * Math.ceil(k / 2) * (r * 2 + 1);
      if (!placed.some((p) => Math.abs(p.x - it.x) < r * 2 + 1 && p.off === off)) break;
    }
    it.off = off;
    placed.push(it);
  }
  return d3.max(placed, (p) => Math.abs(p.off)) || 0;
}

export function renderProducers(container, crossings) {
  const width = container.clientWidth;
  const narrow = width < 600;
  const labelW = narrow ? 0 : Math.min(250, Math.round(width * 0.28));
  const ghostW = narrow ? 52 : 92;
  const r = 4.5;
  const m = { top: 40, right: ghostW + 10, bottom: 30, left: labelW + (narrow ? 34 : 12) };
  const labelH = narrow ? 20 : 0; // on phones the row label sits above the strip

  const rows = buildRows(crossings);
  const yMaxLag = d3.max(crossings, (c) => lagOf(c, state.basis)) || 1;
  const x = d3.scaleLinear().domain([0, Math.ceil(yMaxLag / 10) * 10]).range([m.left, width - m.right]);
  const gx = width - ghostW / 2 - 4;

  // Lay out each row: swarm the opened marks and the waiting marks separately.
  let yCursor = m.top;
  for (const row of rows) {
    row.opened = row.list.filter((c) => c.status === "opened").map((c) => ({ c, x: x(lagOf(c, state.basis)), on: matches(c) }));
    row.ghosts = row.list.filter((c) => c.status === "announced").map((c) => ({ c, x: gx, on: matches(c), ghost: true }));
    const h1 = swarm(row.opened, r);
    // Waiting shows are few per row; spread them sideways inside their column.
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
    const lags = row.opened.filter((d) => d.on).map((d) => lagOf(d.c, state.basis));
    row.n = row.list.filter(matches).length;
    row.median = lags.length >= 3 ? d3.median(lags) : null;
  }
  const height = yCursor + m.bottom;

  const svg = d3.select(container)
    .selectAll("svg")
    .data([null])
    .join("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("width", width)
    .attr("height", height)
    .attr("role", "img")
    .attr("aria-label", `Each show's years waited, in rows by ${groupState.by}.`);
  svg.selectAll("*").remove();

  // The one axis: years waited, along the top, with hairline gridlines.
  const ticks = x.ticks(narrow ? 4 : 8);
  const axis = svg.append("g");
  axis.selectAll("line").data(ticks).join("line")
    .attr("class", (t) => (t === 0 ? "baseline" : "gridline"))
    .attr("x1", (t) => x(t)).attr("x2", (t) => x(t)).attr("y1", m.top - 6).attr("y2", height - m.bottom);
  axis.selectAll("text").data(ticks).join("text")
    .attr("class", "tick-label").attr("x", (t) => x(t)).attr("y", m.top - 12).text((t) => t);
  svg.append("text").attr("class", "axis-title").attr("x", m.left).attr("y", m.top - 28)
    .text(state.basis === "first_staged" ? "Years waited since first staging" : "Years waited since the original run");
  svg.append("line").attr("class", "column-rule").attr("x1", width - ghostW - 4).attr("x2", width - ghostW - 4).attr("y1", m.top - 6).attr("y2", height - m.bottom);
  svg.append("text").attr("class", "column-label").attr("x", gx).attr("y", m.top - 12).text(narrow ? "Waiting" : "Still waiting");

  // Rows
  const rowG = svg.append("g").selectAll("g").data(rows).join("g").attr("class", (d) => `row${d.special ? " is-special" : ""}`);
  rowG.append("line").attr("class", "row-rule").attr("x1", 0).attr("x2", width).attr("y1", (d) => d.y1).attr("y2", (d) => d.y1);
  const label = rowG.append("text").attr("class", "row-label")
    .attr("x", 0)
    .attr("y", (d) => (narrow ? d.y0 + 14 : d.cy + 4));
  label.append("tspan").attr("class", "row-name").text((d) => d.key);
  label.append("tspan").attr("class", "row-count").attr("dx", 8)
    .text((d) => `${d.n}${d.n !== d.list.length ? ` of ${d.list.length}` : ""}`);
  // Long names are trimmed with an ellipsis to fit the label column; the full name shows on hover.
  if (!narrow) {
    label.each(function (d) {
      const name = d3.select(this).select(".row-name");
      let text = d.key;
      while (this.getComputedTextLength() > labelW - 4 && text.length > 4) {
        text = text.slice(0, -2);
        name.text(`${text.trimEnd()}…`);
      }
      if (text !== d.key) d3.select(this).append("title").text(d.key);
    });
  }
  rowG.filter((d) => d.median !== null).append("line").attr("class", "row-median")
    .attr("x1", (d) => x(d.median)).attr("x2", (d) => x(d.median))
    .attr("y1", (d) => d.cy - (d.y1 - d.cy) + 4).attr("y2", (d) => d.y1 - 4);

  // Marks
  const pts = rows.flatMap((row) => [...row.opened, ...row.ghosts].map((d) => ({ ...d, y: row.cy + d.off })));
  const marks = svg.append("g").attr("class", "dots");
  const g = marks.selectAll("g").data(pts).join("g")
    .attr("class", (d) => `dot venue-${d.c.venueGroup.split(" ")[0].toLowerCase()} status-${d.c.status}`)
    .classed("is-off", (d) => !d.on);
  g.each(function (d) {
    const sel = d3.select(this);
    if (d.ghost) sel.append("circle").attr("class", "mark ghost").attr("cx", d.x).attr("cy", d.y).attr("r", r - 0.5);
    else if (d.c.opened.precision === "year") {
      sel.append("rect").attr("class", "mark year").attr("x", d.x - 6).attr("y", d.y - 4).attr("width", 12).attr("height", 8).attr("rx", 4);
    } else sel.append("circle").attr("class", "mark exact").attr("cx", d.x).attr("cy", d.y).attr("r", r);
  });

  // Hover: nearest visible mark; a co-production lights up in every row it sits in.
  const visible = pts.filter((d) => d.on);
  const delaunay = d3.Delaunay.from(visible, (d) => d.x, (d) => d.y);
  const find = ([px, py], pointerType) => {
    if (!visible.length) return null;
    const d = visible[delaunay.find(px, py)];
    const reach = narrow || pointerType === "touch" ? 22 : 14;
    return Math.hypot(d.x - px, d.y - py) <= reach ? d : null;
  };
  const highlight = (d) => {
    marks.classed("has-focus", !!d);
    g.classed("is-focus", (e) => d && e.c === d.c);
  };
  attachHover(svg, { x: labelW, y: m.top - 10, width: width - labelW, height: height - m.top - m.bottom + 20 }, find, highlight);
}
