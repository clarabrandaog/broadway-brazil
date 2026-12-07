// Years along the bottom of a chart. The years a new period starts (2000,
// 2010) get bold labels and a vertical rule.

import { KEY_YEARS } from "../data/crossings.js";

export const isKeyYear = (t) => KEY_YEARS.includes(t);

export const yearLabelClass = (t) => (isKeyYear(t) ? "tick-label is-key" : "tick-label");

export function drawYearLabels(g, { x, ticks, y }) {
  g.selectAll("text").data(ticks).join("text")
    .attr("class", yearLabelClass)
    .attr("x", (t) => x(t)).attr("y", y)
    .text((t) => t);
}

export function drawYearRules(g, { x, y1, y2 }) {
  g.selectAll("line.period-rule").data(KEY_YEARS).join("line")
    .attr("class", "period-rule")
    .attr("x1", (t) => x(t)).attr("x2", (t) => x(t))
    .attr("y1", y1).attr("y2", y2);
}
