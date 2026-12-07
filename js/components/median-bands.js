// The typical wait in each period: a line at the median, a light band for
// the middle half of shows, and the value written at the top of the period
// (where the plot is empty, so the marks near the line stay readable).

import { plural } from "../lib/format.js";

// groups: [{ period, values }] with values sorted (see valuesByPeriod).
export function drawMedianBands(g, { groups, x, y, top, narrow }) {
  g.selectAll("*").remove();
  for (const { period: p, values } of groups) {
    if (!values.length) continue;
    const x0 = x(Math.max(x.domain()[0], p.from));
    const x1 = x(p.to + 1);
    const med = d3.median(values);
    const q1 = d3.quantile(values, 0.25);
    const q3 = d3.quantile(values, 0.75);
    g.append("rect").attr("class", "iqr")
      .attr("x", x0).attr("width", x1 - x0)
      .attr("y", y(q3)).attr("height", Math.max(1, y(q1) - y(q3)));
    g.append("line").attr("class", "median")
      .attr("x1", x0).attr("x2", x1).attr("y1", y(med)).attr("y2", y(med));
    // On narrow screens the last two periods are too close, so the last label drops a row.
    const cx = (x0 + x1) / 2;
    const row = narrow && p.id === "now" ? 46 : 0;
    g.append("text").attr("class", "median-kicker").attr("x", cx).attr("y", top + 12 + row)
      .text(x1 - x0 > 90 ? "typical wait" : "typical");
    g.append("text").attr("class", "median-label").attr("x", cx).attr("y", top + 32 + row)
      .text(plural(med, "yr"));
  }
}
