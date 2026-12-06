// View 1: Two shores. Origin timeline on top, Brazil timeline below, one
// slanted line per show. Steeper line = shorter wait.

import { originOf } from "../data.js";
import { state, matches } from "../filters.js";
import { attachHover } from "../interact.js";

const ANNOTATIONS = [
  { id: "my-fair-lady", text: "My Fair Lady, the first, 1962", f: 0.5, anchor: "start", dx: 6 },
  { id: "kiss-me-kate", text: "Kiss Me Kate waited 67 years", f: 0.32, anchor: "start", dx: 6 },
  { id: "les-miserables", text: "Les Misérables, 2001", f: 0.78, anchor: "end", dx: -6 },
];

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  let t = len2 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

export function renderShores(container, crossings) {
  const width = container.clientWidth;
  const narrow = width < 600;
  const height = narrow ? Math.max(380, Math.round(width * 1.05)) : Math.min(560, Math.round(width * 0.52));
  const m = { top: 34, right: narrow ? 14 : 24, bottom: 46, left: narrow ? 14 : 24 };
  const yTop = m.top;
  const yBot = height - m.bottom;

  const minYear = d3.min(crossings, (c) => originOf(c, state.basis));
  const x = d3.scaleLinear().domain([Math.floor(minYear / 10) * 10 - 2, 2027.5]).range([m.left, width - m.right]);

  const svg = d3.select(container)
    .selectAll("svg")
    .data([null])
    .join("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("width", width)
    .attr("height", height)
    .attr("role", "img")
    .attr("aria-label", "Lines connecting each musical's original opening year, on the top line, to its first Brazilian production, on the bottom line.");

  svg.selectAll("*").remove();

  // Shores
  const shores = svg.append("g").attr("class", "shores");
  for (const [y, label, dy] of [[yTop, state.basis === "first_staged" ? "Origin: first staging of any kind" : "Origin: first commercial run", -10], [yBot, "Brazil: first production", -8]]) {
    shores.append("line").attr("class", "shore").attr("x1", m.left).attr("x2", width - m.right).attr("y1", y).attr("y2", y);
    shores.append("text").attr("class", "shore-label").attr("x", m.left).attr("y", y + dy).text(label);
  }

  // The one axis: years, under the Brazil shore. 1999 and 2010 mark the periods.
  const ticks = (narrow ? [1940, 1960, 1980, 1999, 2026] : [1930, 1940, 1950, 1960, 1970, 1980, 1990, 1999, 2010, 2020, 2026])
    .filter((t) => t >= x.domain()[0]);
  const axis = svg.append("g").attr("class", "axis");
  const tick = axis.selectAll("g").data(ticks).join("g").attr("transform", (t) => `translate(${x(t)},0)`);
  tick.append("line").attr("y1", yBot).attr("y2", yBot + 5).attr("class", "tick");
  tick.append("line").attr("y1", yTop).attr("y2", yTop - 4).attr("class", "tick");
  tick.append("text")
    .attr("y", yBot + 20)
    .attr("class", (t) => (t === 1999 || t === 2010 ? "tick-label is-key" : "tick-label"))
    .text((t) => t);

  for (const year of [1999, 2010]) {
    axis.append("line").attr("class", "period-rule").attr("x1", x(year)).attr("x2", x(year)).attr("y1", yBot - 22).attr("y2", yBot);
  }

  // Lines: ghosts underneath, then crossings.
  const segs = crossings.map((c) => ({
    c,
    x1: x(originOf(c, state.basis) + 0.5),
    y1: yTop,
    x2: x(c.landing.t),
    y2: yBot,
    on: matches(c),
  }));
  segs.sort((a, b) => (a.c.status === b.c.status ? 0 : a.c.status === "announced" ? -1 : 1));

  const lines = svg.append("g").attr("class", "crossings");
  const g = lines.selectAll("g").data(segs, (d) => d.c.id).join("g")
    .attr("class", (d) => `crossing venue-${d.c.venueGroup.split(" ")[0].toLowerCase()} status-${d.c.status}`)
    .classed("is-off", (d) => !d.on);

  g.append("line")
    .attr("class", "crossing-line")
    .attr("x1", (d) => d.x1).attr("y1", (d) => d.y1)
    .attr("x2", (d) => d.x2).attr("y2", (d) => d.y2);

  // Landing marks show date precision: a bar the width of the year when only
  // the year is known, a dot when the month or day is known, a ring for ghosts.
  g.each(function (d) {
    const sel = d3.select(this);
    if (d.c.status === "announced") {
      sel.append("circle").attr("class", "landing ghost").attr("cx", d.x2).attr("cy", yBot).attr("r", 3.5);
    } else if (d.c.opened.precision === "year") {
      const w = Math.max(4, x(d.c.opened.t1) - x(d.c.opened.t0));
      sel.append("rect").attr("class", "landing year")
        .attr("x", d.x2 - w / 2).attr("y", yBot - 2.5).attr("width", w).attr("height", 5).attr("rx", 2.5);
    } else {
      sel.append("circle").attr("class", "landing exact").attr("cx", d.x2).attr("cy", yBot).attr("r", 3);
    }
  });

  // Annotations, kept to three and dropped on narrow screens.
  if (!narrow) {
    const notes = svg.append("g").attr("class", "annotations");
    for (const a of ANNOTATIONS) {
      const s = segs.find((d) => d.c.id === a.id);
      if (!s || !s.on) continue;
      const px = s.x1 + (s.x2 - s.x1) * a.f;
      const py = s.y1 + (s.y2 - s.y1) * a.f;
      notes.append("circle").attr("class", "note-dot").attr("cx", px).attr("cy", py).attr("r", 2.5);
      notes.append("text").attr("class", "note").attr("x", px + a.dx).attr("y", py + 4).attr("text-anchor", a.anchor).text(a.text);
    }
  }

  // Hover: the nearest visible line within reach, so thin lines are easy to hit.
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
  const highlight = (s) => {
    lines.classed("has-focus", !!s);
    g.classed("is-focus", (d) => d === s);
    if (s) g.filter((d) => d === s).raise();
  };
  attachHover(svg, { x: 0, y: yTop - 12, width, height: yBot - yTop + 24 }, find, highlight);
}
