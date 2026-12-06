// View 2: The lag. Brazilian opening year against years waited, with the
// median wait for each period and a side column for shows still waiting.

import { lagOf, originOf, PERIODS, periodOf, NOW_YEAR } from "../data.js";
import { state, matches } from "../filters.js";
import { attachHover } from "../interact.js";

const ANNOTATIONS = [
  { id: "kiss-me-kate", text: "Kiss Me Kate, 67 years", dx: -8, dy: 4, anchor: "end" },
  { id: "les-miserables", text: "Les Misérables, 2001", dx: -8, dy: -8, anchor: "end" },
];

// Spread marks that share a column so they don't sit on top of each other.
function dodge(items, center, minGap, step) {
  const placed = [];
  for (const it of items.sort((a, b) => a.y - b.y)) {
    let offset = 0;
    for (let k = 0; k < 12; k++) {
      offset = k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * step;
      const x = center + offset;
      if (!placed.some((p) => Math.abs(p.x - x) < minGap && Math.abs(p.y - it.y) < minGap)) break;
    }
    it.x = center + offset;
    placed.push(it);
  }
}

export function renderLag(container, crossings) {
  const width = container.clientWidth;
  const narrow = width < 600;
  const height = narrow ? Math.max(400, Math.round(width * 1.1)) : Math.min(560, Math.round(width * 0.52));
  const ghostW = narrow ? 56 : 92;
  const m = { top: 30, right: ghostW + 10, bottom: 44, left: narrow ? 34 : 44 };

  const opened = crossings.filter((c) => c.status === "opened");
  const ghosts = crossings.filter((c) => c.status === "announced");
  const waitSoFar = (c) => NOW_YEAR - originOf(c, state.basis);

  const x = d3.scaleLinear().domain([1960, 2027.5]).range([m.left, width - m.right]);
  const yMax = d3.max([...opened.map((c) => lagOf(c, state.basis)), ...ghosts.map(waitSoFar)]);
  const y = d3.scaleLinear().domain([0, Math.ceil(yMax / 10) * 10]).range([height - m.bottom, m.top]);

  const svg = d3.select(container)
    .selectAll("svg")
    .data([null])
    .join("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("width", width)
    .attr("height", height)
    .attr("role", "img")
    .attr("aria-label", "Scatter plot of each show's first Brazilian opening year against the years it waited, with the median wait for each period.");
  svg.selectAll("*").remove();

  // Grid and the years-waited scale
  const yTicks = y.ticks(narrow ? 5 : 10);
  const grid = svg.append("g").attr("class", "grid");
  grid.selectAll("line").data(yTicks).join("line")
    .attr("x1", m.left).attr("x2", width - 8)
    .attr("y1", (t) => y(t)).attr("y2", (t) => y(t))
    .attr("class", (t) => (t === 0 ? "baseline" : "gridline"));
  grid.selectAll("text").data(yTicks).join("text")
    .attr("class", "tick-label y")
    .attr("x", m.left - 8).attr("y", (t) => y(t) + 4)
    .text((t) => t);
  svg.append("text").attr("class", "axis-title").attr("x", m.left - 8).attr("y", m.top - 14).attr("text-anchor", "start")
    .text(state.basis === "first_staged" ? "Years waited since first staging" : "Years waited since the original run");

  // Opening years along the bottom; 1999 and 2010 split the periods.
  const xTicks = narrow ? [1960, 1980, 1999, 2026] : [1960, 1970, 1980, 1990, 1999, 2010, 2020, 2026];
  svg.append("g").selectAll("text").data(xTicks).join("text")
    .attr("class", (t) => (t === 1999 || t === 2010 ? "tick-label is-key" : "tick-label"))
    .attr("x", (t) => x(t)).attr("y", height - m.bottom + 20).text((t) => t);
  svg.append("text").attr("class", "axis-note").attr("x", width - m.right).attr("y", height - 6).attr("text-anchor", "end")
    .text("Year of first Brazilian opening");
  for (const yr of [1999, 2010]) {
    svg.append("line").attr("class", "period-rule").attr("x1", x(yr)).attr("x2", x(yr)).attr("y1", m.top).attr("y2", height - m.bottom);
  }

  // Period medians: a line at the median, a light band for the middle half.
  const visibleOpened = opened.filter(matches);
  const periods = svg.append("g").attr("class", "periods-layer");
  for (const p of PERIODS) {
    const lags = visibleOpened.filter((c) => periodOf(c.opened.year) === p).map((c) => lagOf(c, state.basis)).sort(d3.ascending);
    if (!lags.length) continue;
    const x0 = x(Math.max(x.domain()[0], p.from));
    const x1 = x(p.to + 1);
    const med = d3.median(lags);
    const q1 = d3.quantile(lags, 0.25);
    const q3 = d3.quantile(lags, 0.75);
    periods.append("rect").attr("class", "iqr").attr("x", x0).attr("width", x1 - x0).attr("y", y(q3)).attr("height", Math.max(1, y(q1) - y(q3)));
    periods.append("line").attr("class", "median").attr("x1", x0).attr("x2", x1).attr("y1", y(med)).attr("y2", y(med));
    // Labels sit at the top of each period, where the plot is empty, so the
    // dots near the median line stay readable.
    const cx = (x0 + x1) / 2;
    // On narrow screens the last two periods are too close: drop the last label a row.
    const row = narrow && p.id === "now" ? 46 : 0;
    periods.append("text").attr("class", "median-kicker").attr("x", cx).attr("y", m.top + 12 + row)
      .text(x1 - x0 > 90 ? "median wait" : "median");
    periods.append("text").attr("class", "median-label").attr("x", cx).attr("y", m.top + 32 + row)
      .text(`${med} yr${med === 1 ? "" : "s"}`);
  }

  // Shows still waiting, in their own column.
  const gx0 = width - ghostW;
  svg.append("line").attr("class", "column-rule").attr("x1", gx0 - 4).attr("x2", gx0 - 4).attr("y1", m.top).attr("y2", height - m.bottom);
  svg.append("text").attr("class", "column-label").attr("x", gx0 + ghostW / 2 - 4).attr("y", height - m.bottom + 18).text(narrow ? "Waiting" : "Still waiting");
  if (!narrow) {
    svg.append("text").attr("class", "column-label sub").attr("x", gx0 + ghostW / 2 - 4).attr("y", height - m.bottom + 32).text("wait so far");
  }

  const pts = [
    ...opened.map((c) => ({ c, x: x(c.opened.t), y: y(lagOf(c, state.basis)), on: matches(c) })),
  ];
  const ghostPts = ghosts.map((c) => ({ c, y: y(waitSoFar(c)), on: matches(c) }));
  dodge(ghostPts, gx0 + ghostW / 2 - 4, 9, 9);
  pts.push(...ghostPts);

  const marks = svg.append("g").attr("class", "dots");
  const g = marks.selectAll("g").data(pts, (d) => d.c.id).join("g")
    .attr("class", (d) => `dot venue-${d.c.venueGroup.split(" ")[0].toLowerCase()} status-${d.c.status}`)
    .classed("is-off", (d) => !d.on);
  g.each(function (d) {
    const sel = d3.select(this);
    if (d.c.status === "announced") {
      sel.append("circle").attr("class", "mark ghost").attr("cx", d.x).attr("cy", d.y).attr("r", 4);
    } else if (d.c.opened.precision === "year") {
      const w = Math.max(8, x(d.c.opened.t1) - x(d.c.opened.t0));
      sel.append("rect").attr("class", "mark year").attr("x", d.x - w / 2).attr("y", d.y - 4).attr("width", w).attr("height", 8).attr("rx", 4);
    } else {
      sel.append("circle").attr("class", "mark exact").attr("cx", d.x).attr("cy", d.y).attr("r", 4.5);
    }
  });
  // Matching marks drawn above faded ones.
  g.filter((d) => d.on).raise();

  if (!narrow) {
    const notes = svg.append("g").attr("class", "annotations");
    for (const a of ANNOTATIONS) {
      const d = pts.find((p) => p.c.id === a.id);
      if (!d || !d.on) continue;
      notes.append("text").attr("class", "note").attr("x", d.x + a.dx).attr("y", d.y + a.dy).attr("text-anchor", a.anchor).text(a.text);
    }
  }

  // Hover: nearest visible mark.
  const visible = pts.filter((d) => d.on);
  const delaunay = d3.Delaunay.from(visible, (d) => d.x, (d) => d.y);
  const find = ([px, py], pointerType) => {
    if (!visible.length) return null;
    const d = visible[delaunay.find(px, py)];
    const reach = narrow || pointerType === "touch" ? 28 : 18;
    return Math.hypot(d.x - px, d.y - py) <= reach ? d : null;
  };
  const highlight = (d) => {
    marks.classed("has-focus", !!d);
    g.classed("is-focus", (e) => e === d);
    if (d) g.filter((e) => e === d).raise();
  };
  attachHover(svg, { x: 0, y: m.top - 10, width, height: height - m.top - m.bottom + 20 }, find, highlight);
}
