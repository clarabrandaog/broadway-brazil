// Explorer view 1: Two shores. Origin timeline on top, Brazil timeline below,
// one slanted line per show. A steeper line is a shorter wait.
// renderShores(container, crossings, { basis }) -> { focus(predicate) }

import { originOf } from "../data/crossings.js";
import { distToSegment } from "../lib/layout.js";
import { svgFrame } from "../components/svg-frame.js";
import { appendShowMark, markClass } from "../components/show-mark.js";
import { drawYearRules, yearLabelClass } from "../components/year-axis.js";
import { attachHover, focusHighlighter } from "../components/hover.js";
import { crossingCard } from "../components/crossing-card.js";

// A few labelled lines; `f` is how far along the line the label sits.
const NOTES = [
  { id: "my-fair-lady", text: "My Fair Lady, the first, 1962", f: 0.5, anchor: "start", dx: 6 },
  { id: "kiss-me-kate", text: "Kiss Me Kate waited 67 years", f: 0.32, anchor: "start", dx: 6 },
  { id: "les-miserables", text: "Les Misérables, 2001", f: 0.78, anchor: "end", dx: -6 },
];

export function renderShores(container, crossings, { basis = "origin" } = {}) {
  const width = container.clientWidth;
  const narrow = width < 600;
  const height = narrow ? Math.max(380, Math.round(width * 1.05)) : Math.min(560, Math.round(width * 0.52));
  const m = { top: 34, right: narrow ? 14 : 24, bottom: 46, left: narrow ? 14 : 24 };
  const yTop = m.top;
  const yBot = height - m.bottom;

  const minYear = d3.min(crossings, (c) => originOf(c, basis));
  const x = d3.scaleLinear().domain([Math.floor(minYear / 10) * 10 - 2, 2027.5]).range([m.left, width - m.right]);

  const svg = svgFrame(container, {
    width, height,
    label: "Lines connecting each musical's original opening year, on the top line, to its first Brazilian production, on the bottom line.",
  });

  // The two shores
  const shores = svg.append("g").attr("class", "shores");
  const originLabel = basis === "first_staged" ? "Origin: first staging of any kind" : "Origin: first commercial run";
  for (const [y, label, dy] of [[yTop, originLabel, -10], [yBot, "Brazil: first production", -8]]) {
    shores.append("line").attr("class", "shore").attr("x1", m.left).attr("x2", width - m.right).attr("y1", y).attr("y2", y);
    shores.append("text").attr("class", "shore-label").attr("x", m.left).attr("y", y + dy).text(label);
  }

  // The one axis: years, under the Brazil shore, with ticks on both shores.
  const ticks = (narrow ? [1940, 1960, 1980, 2000, 2026] : [1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020, 2026])
    .filter((t) => t >= x.domain()[0]);
  const axis = svg.append("g").attr("class", "axis");
  const tick = axis.selectAll("g").data(ticks).join("g").attr("transform", (t) => `translate(${x(t)},0)`);
  tick.append("line").attr("y1", yBot).attr("y2", yBot + 5).attr("class", "tick");
  tick.append("line").attr("y1", yTop).attr("y2", yTop - 4).attr("class", "tick");
  tick.append("text").attr("y", yBot + 20).attr("class", yearLabelClass).text((t) => t);
  drawYearRules(axis, { x, y1: yBot - 22, y2: yBot });

  // One line per show: ghosts underneath, then the shows that opened.
  const segs = crossings.map((c) => ({
    c,
    x1: x(originOf(c, basis) + 0.5),
    y1: yTop,
    x2: x(c.landing.t),
    y2: yBot,
    on: true,
  }));
  segs.sort((a, b) => (a.c.status === b.c.status ? 0 : a.c.status === "announced" ? -1 : 1));

  const lines = svg.append("g").attr("class", "crossings");
  const g = lines.selectAll("g").data(segs, (d) => d.c.id).join("g").attr("class", (d) => markClass(d.c, "crossing"));
  g.append("line")
    .attr("class", "crossing-line")
    .attr("x1", (d) => d.x1).attr("y1", (d) => d.y1)
    .attr("x2", (d) => d.x2).attr("y2", (d) => d.y2);
  g.each(function (d) {
    appendShowMark(d3.select(this), d.c, {
      cls: "landing", cx: d.x2, cy: yBot, exactR: 3, ghostR: 3.5, yearHeight: 5,
      yearWidth: d.c.opened ? Math.max(4, x(d.c.opened.t1) - x(d.c.opened.t0)) : 0,
    });
  });

  // Labels on a few lines; dropped on narrow screens.
  const notesG = svg.append("g").attr("class", "annotations");
  const drawNotes = () => {
    notesG.selectAll("*").remove();
    if (narrow) return;
    for (const a of NOTES) {
      const s = segs.find((d) => d.c.id === a.id);
      if (!s || !s.on) continue;
      const px = s.x1 + (s.x2 - s.x1) * a.f;
      const py = s.y1 + (s.y2 - s.y1) * a.f;
      notesG.append("circle").attr("class", "note-dot").attr("cx", px).attr("cy", py).attr("r", 2.5);
      notesG.append("text").attr("class", "note").attr("x", px + a.dx).attr("y", py + 4).attr("text-anchor", a.anchor).text(a.text);
    }
  };

  // Hover: the nearest lit line within reach, so thin lines are easy to hit.
  const find = ([px, py], pointerType) => {
    if (py < yTop - 12 || py > yBot + 12) return null;
    let best = null;
    let bestD = narrow || pointerType === "touch" ? 18 : 10;
    for (const s of segs) {
      if (!s.on) continue;
      const dd = distToSegment(px, py, s.x1, s.y1, s.x2, s.y2);
      if (dd < bestD) { bestD = dd; best = s; }
    }
    return best;
  };
  attachHover(svg, {
    box: { x: 0, y: yTop - 12, width, height: yBot - yTop + 24 },
    find,
    highlight: focusHighlighter(lines, g),
    html: (d, full) => crossingCard(d.c, basis, { full }),
  });

  const api = {
    focus(pred) {
      segs.forEach((d) => (d.on = pred(d.c)));
      g.classed("is-off", (d) => !d.on);
      g.filter((d) => d.on).raise();
      drawNotes();
      return api;
    },
  };
  return api;
}
