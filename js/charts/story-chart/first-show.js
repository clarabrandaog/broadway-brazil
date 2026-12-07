// The story's first scene: one show, its origin and its Brazilian opening,
// joined by an arc, on a scale zoomed in so the arc is centred.

import { yearsLabel } from "../../lib/format.js";
import { setCircle } from "./layouts.js";

// Height of the arc for a given span, and of the playbill resting on it.
export const arcHeight = (geo, x0, x1) => Math.min(geo.height * 0.35, (x1 - x0) * 0.45);
export const arcPlaybillHeight = (geo) => Math.min((geo.base - geo.m.top) * 0.38, geo.narrow ? 150 : 210);

// Lays out the scene for show `d`. Returns the zoomed scale, the axis line
// and the ticks to label.
export function layoutFirstShow(shows, geo, d) {
  const { width, height, m, narrow, x, r } = geo;
  // Even padding on both sides, so the arc (and the playbill on it) is centred.
  const centre = (d.c.originYear + d.year + 1) / 2;
  const half = (d.year - d.c.originYear) / 2 + 3.5;
  const xs = d3.scaleLinear().domain([centre - half, centre + half]).range([m.left, width - m.left]);
  // Centre the group top to bottom: from the top of the playbill on the arc
  // down to the city names under the axis.
  const above = 12 + 0.75 * arcHeight(geo, xs(d.c.originYear + 0.5), xs(d.year + 0.5)) - 6 + arcPlaybillHeight(geo);
  const below = 46;
  const line = Math.round(height / 2 + (above - below) / 2);
  // Hidden dots wait above their own year on the full scale, ready to fall.
  for (const e of shows) {
    e.tx = e.shown ? xs(e.year + 0.5) : x(e.year + 0.5);
    e.ty = e.shown ? line - 18 : m.top - 10;
    setCircle(e, e.shown ? (narrow ? 11 : 14) : r);
  }
  // Every year (every other on phones), plus the two that matter.
  const keys = [d.c.originYear, d.year];
  const t0 = Math.ceil(xs.domain()[0]);
  const t1 = Math.floor(xs.domain()[1] - 0.5);
  const ticks = d3.range(t0, t1 + 1)
    .filter((t) => t % (narrow ? 2 : 1) === 0 && !keys.includes(t))
    .concat(keys);
  return { xs, line, ticks, keyTicks: keys };
}

// Draws the arc, its label and the two place names. Returns where the arc
// peaks, for the playbill to sit on.
export function drawArc(g, geo, d, xs, line) {
  g.selectAll("*").remove();
  const x0 = xs(d.c.originYear + 0.5);
  const x1 = d.tx;
  const h = arcHeight(geo, x0, x1);
  const y0 = line - 12;
  g.append("path").attr("class", "g-arc")
    .attr("d", `M${x0},${y0} C${x0},${y0 - h} ${x1},${y0 - h} ${x1},${d.ty - d.hh - 4}`);
  g.append("circle").attr("class", "g-origin").attr("cx", x0).attr("cy", y0).attr("r", 6);
  // The top of the curve; the playbill sits on it and the years go just under it.
  const apex = y0 - h * 0.75;
  const cx = (x0 + x1) / 2;
  g.append("text").attr("class", "g-arc-label").attr("x", cx).attr("y", apex + 30)
    .text(yearsLabel(d.c.opened.year - d.c.originYear));
  g.append("text").attr("class", "g-place").attr("x", x0).attr("y", line + 40).attr("text-anchor", "middle")
    .text(d.c.show.origin_city || d.c.venue);
  g.append("text").attr("class", "g-place").attr("x", x1).attr("y", line + 40).attr("text-anchor", "middle")
    .text(d.c.city === "Unknown" ? "Brazil" : d.c.city);
  return { cx, apex };
}
