// The typical wait in each period: a line at the median, a light band for
// the middle half of shows, and the value written above the plot, over the
// period's years, so no mark ever sits under it.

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
    drawLabel(g, p, med, x0, x1, top, narrow);
  }
}

// Labels sit in a band above the plot, LABEL_BAND tall (NARROW_BAND on narrow
// screens, where the last two periods are too close, so the middle one rises a row).
export const LABEL_BAND = 46;
export const NARROW_BAND = 88;
function drawLabel(g, p, med, x0, x1, top, narrow) {
  const cx = (x0 + x1) / 2;
  const row = narrow && p.id === "mid" ? -42 : 0;
  g.append("text").attr("class", "median-kicker").attr("x", cx).attr("y", top - 30 + row)
    .text(x1 - x0 > 90 ? "typical wait" : "typical");
  g.append("text").attr("class", "median-label").attr("x", cx).attr("y", top - 10 + row)
    .text(plural(med, "yr"));
}

// Only the labels, for charts with no value axis: each period's name and
// typical wait, over its span of years. Labels too close to each other are
// pushed apart, so short periods stay readable.
const MIN_GAP = 92;

// `focus`: the id of a period to pick out; the other labels fade back.
// A group's `from` (its first year with a show) centres its label on the
// years it covers, instead of the period's open start.
export function drawMedianLabels(g, { groups, x, top, focus = null, title = "Typical wait, by year of Brazilian opening" }) {
  g.selectAll("*").remove();
  const labels = groups
    .filter((d) => d.values.length)
    .map(({ period: p, values, from = p.from }) => ({ p, med: d3.median(values), cx: (x(Math.max(x.domain()[0], from)) + x(p.to + 1)) / 2 }));
  // Spread from left to right, then pull back inside the right edge.
  const [left, right] = x.range();
  for (let i = 1; i < labels.length; i++) labels[i].cx = Math.max(labels[i].cx, labels[i - 1].cx + MIN_GAP);
  const over = labels.length ? labels[labels.length - 1].cx + MIN_GAP / 2 - right : 0;
  if (over > 0) labels.forEach((l) => (l.cx = Math.max(left + MIN_GAP / 2, l.cx - over)));
  for (let i = labels.length - 2; i >= 0; i--) labels[i].cx = Math.min(labels[i].cx, labels[i + 1].cx - MIN_GAP);

  g.append("text").attr("class", "axis-title").attr("x", left).attr("y", top - 14).text(title);
  for (const l of labels) {
    const dim = !!focus && l.p.id !== focus;
    g.append("text").attr("class", "median-kicker").classed("is-dim", dim).attr("x", l.cx).attr("y", top + 12).text(l.p.label);
    g.append("text").attr("class", "median-label").classed("is-dim", dim).attr("x", l.cx).attr("y", top + 32).text(plural(l.med, "yr"));
  }
  return labels.map((l) => ({ id: l.p.id, x0: l.cx - LABEL_HALF, x1: l.cx + LABEL_HALF }));
}
const LABEL_HALF = 40; // half a label's width, about

// A rounded box around one period, from `y1` to `y2`: the years `span`
// ([first, last]) on the x scale, widened to take in `label` ({ x0, x1 } in
// px) when its label sits off to one side. It glides from period to period,
// and fades out when `span` is null.
export function drawPeriodFocus(g, { span, label = null, x, y1, y2, dur }) {
  const box = g.selectAll("rect.period-focus").data([0])
    .join((enter) => enter.append("rect").attr("class", "period-focus").attr("rx", 8).style("opacity", 0));
  if (!span) {
    box.transition().duration(dur / 2).style("opacity", 0);
    return;
  }
  const PAD = 8;
  const x0 = Math.min(x(span[0]) - PAD, label ? label.x0 : Infinity);
  const x1 = Math.max(x(span[1] + 1) + PAD, label ? label.x1 : -Infinity);
  // Appearing, it starts where it lands; moving, it glides there.
  if (+box.style("opacity") < 0.05) box.attr("x", x0).attr("width", x1 - x0).attr("y", y1).attr("height", y2 - y1);
  box.transition().duration(dur)
    .attr("x", x0).attr("width", x1 - x0).attr("y", y1).attr("height", y2 - y1)
    .style("opacity", 1);
}
