// Explorer view 2: The lag. Brazilian opening year against years waited,
// with the typical (median) wait in each period, and a column at the right
// for shows still waiting.
// renderLag(container, crossings, { basis }) -> { focus(predicate) }

import { lagOf, waitSoFar, valuesByPeriod } from "../data/crossings.js";
import { dodge } from "../lib/layout.js";
import { svgFrame } from "../components/svg-frame.js";
import { appendShowMark, markClass } from "../components/show-mark.js";
import { drawValueAxis } from "../components/value-axis.js";
import { drawYearLabels, drawYearRules } from "../components/year-axis.js";
import { drawMedianBands, LABEL_BAND, NARROW_BAND } from "../components/median-bands.js";
import { attachHover, pointFinder, focusHighlighter } from "../components/hover.js";
import { crossingCard } from "../components/crossing-card.js";

const NOTES = [
  { id: "kiss-me-kate", text: "Kiss Me Kate, 67 years", dx: -8, dy: 4, anchor: "end" },
  { id: "les-miserables", text: "Les Misérables, 2001", dx: -8, dy: -8, anchor: "end" },
];

export function renderLag(container, crossings, { basis = "origin" } = {}) {
  const width = container.clientWidth;
  const narrow = width < 600;
  const band = narrow ? NARROW_BAND : LABEL_BAND; // the typical-wait labels, above the plot
  const height = (narrow ? Math.max(400, Math.round(width * 1.1)) : Math.min(560, Math.round(width * 0.52))) + band;
  const ghostW = narrow ? 56 : 92;
  const m = { top: 30 + band, right: ghostW + 10, bottom: 44, left: narrow ? 34 : 44 };
  const base = height - m.bottom;

  const opened = crossings.filter((c) => c.status === "opened");
  const ghosts = crossings.filter((c) => c.status === "announced");

  const x = d3.scaleLinear().domain([1960, 2027.5]).range([m.left, width - m.right]);
  const yMax = d3.max([...opened.map((c) => lagOf(c, basis)), ...ghosts.map((c) => waitSoFar(c, basis))]);
  const y = d3.scaleLinear().domain([0, Math.ceil(yMax / 10) * 10]).range([base, m.top]);

  const svg = svgFrame(container, {
    width, height,
    label: "Scatter plot of each show's first Brazilian opening year against the years it waited, with the median wait for each period.",
  });

  // Years waited up the side; opening years along the bottom.
  drawValueAxis(svg.append("g").attr("class", "grid"), {
    y, ticks: y.ticks(narrow ? 5 : 10), x1: m.left, x2: width - 8, labelX: m.left - 8, zeroLine: true,
    title: basis === "first_staged" ? "Years waited since first staging" : "Years waited since the original run",
    titleY: m.top - band - 14,
  });
  drawYearLabels(svg.append("g"), {
    x, y: base + 20,
    ticks: narrow ? [1960, 1980, 2000, 2026] : [1960, 1970, 1980, 1990, 2000, 2010, 2020, 2026],
  });
  // The year axis's title, centred under the years (not under the waiting column).
  svg.append("text").attr("class", "axis-note").attr("x", (m.left + width - ghostW - 4) / 2).attr("y", height - 6).attr("text-anchor", "middle")
    .text("Year of first Brazilian opening");
  drawYearRules(svg.append("g"), { x, y1: m.top, y2: base });

  // Typical wait per period, from whichever shows are lit, so filters change it.
  const periods = svg.append("g").attr("class", "periods-layer");

  // Shows still waiting, in their own column.
  const gx0 = width - ghostW;
  const gxMid = gx0 + ghostW / 2 - 4;
  svg.append("line").attr("class", "column-rule").attr("x1", gx0 - 4).attr("x2", gx0 - 4).attr("y1", m.top).attr("y2", base);
  // Its header sits with the typical waits, above the plot: how many shows
  // announced for Brazil are still waiting (they are placed by their wait so far).
  svg.append("text").attr("class", "median-kicker").attr("x", gxMid).attr("y", m.top - 30).text(narrow ? "waiting" : "still waiting");
  const waitingCount = svg.append("text").attr("class", "median-label").attr("x", gxMid).attr("y", m.top - 10);

  const pts = opened.map((c) => ({ c, x: x(c.opened.t), y: y(lagOf(c, basis)), on: true }));
  const ghostPts = ghosts.map((c) => ({ c, y: y(waitSoFar(c, basis)), on: true }));
  dodge(ghostPts, gxMid, 9, 9);
  pts.push(...ghostPts);

  const marks = svg.append("g").attr("class", "dots");
  const g = marks.selectAll("g").data(pts, (d) => d.c.id).join("g").attr("class", (d) => markClass(d.c, "dot"));
  g.each(function (d) {
    appendShowMark(d3.select(this), d.c, {
      cx: d.x, cy: d.y, exactR: 4.5, ghostR: 4, yearHeight: 8,
      yearWidth: d.c.opened ? Math.max(8, x(d.c.opened.t1) - x(d.c.opened.t0)) : 0,
    });
  });

  // Labels on a few shows; dropped on narrow screens.
  const notesG = svg.append("g").attr("class", "annotations");
  const drawNotes = () => {
    notesG.selectAll("*").remove();
    if (narrow) return;
    for (const a of NOTES) {
      const d = pts.find((p) => p.c.id === a.id);
      if (!d || !d.on) continue;
      notesG.append("text").attr("class", "note").attr("x", d.x + a.dx).attr("y", d.y + a.dy).attr("text-anchor", a.anchor).text(a.text);
    }
  };

  const finder = pointFinder({ reach: (pointerType) => (narrow || pointerType === "touch" ? 28 : 18) });
  attachHover(svg, {
    box: { x: 0, y: m.top - 10, width, height: height - m.top - m.bottom + 20 },
    find: finder.find,
    highlight: focusHighlighter(marks, g),
    html: (d, full) => crossingCard(d.c, basis, { full, playbill: true }),
  });

  const api = {
    focus(pred) {
      pts.forEach((d) => (d.on = pred(d.c)));
      g.classed("is-off", (d) => !d.on);
      g.filter((d) => d.on).raise();
      finder.set(pts.filter((d) => d.on));
      const lit = pts.filter((d) => d.on && d.c.status === "opened");
      drawMedianBands(periods, {
        groups: valuesByPeriod(lit, (d) => d.c.opened.year, (d) => lagOf(d.c, basis)),
        x, y, top: m.top, narrow,
      });
      const waiting = pts.filter((d) => d.on && d.c.status === "announced").length;
      waitingCount.text(narrow ? waiting : `${waiting} ${waiting === 1 ? "show" : "shows"}`);
      drawNotes();
      return api;
    },
  };
  return api;
}
