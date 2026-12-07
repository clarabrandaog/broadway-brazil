// The story chart's supporting layers: the year axis, the running count,
// city labels and notes. Each draws into its own <g>.

import { isKeyYear } from "../../components/year-axis.js";

// Year labels and baseline, animated between scenes.
// `xs` is the scale for this scene; `mid` shifts labels into the middle of
// their year; `line` is where the axis sits (the baseline, except in the
// first scene, where the whole group is centred top to bottom).
export function drawXAxis(g, geo, dur, { xs, ticks, keyTicks, mid = 0, line = geo.base }) {
  const { x, m, width, base } = geo;
  const isKey = keyTicks ? (t) => keyTicks.includes(t) : isKeyYear;
  const sel = g.selectAll("text.tick-label").data(ticks, (t) => t);
  sel.exit().transition().duration(dur / 2).style("opacity", 0).remove();
  sel.enter().append("text")
    .attr("class", "tick-label")
    .attr("y", base + 20)
    .attr("x", (t) => x(t))
    .style("opacity", 0)
    .text((t) => t)
    .merge(sel)
    .classed("is-key", isKey)
    .transition().duration(dur)
    .attr("x", (t) => xs(t + mid))
    .attr("y", line + 20)
    .style("opacity", 1);
  const bl = g.selectAll("line.baseline").data([null]).join("line")
    .attr("class", "baseline").attr("x1", m.left - 6).attr("x2", width - m.right);
  if (bl.attr("y1") === null) bl.attr("y1", line).attr("y2", line);
  bl.transition().duration(dur).attr("y1", line).attr("y2", line);
}

// The big number of musicals in the pile.
export function drawCount(g, geo, n) {
  g.selectAll("*").remove();
  const t = g.append("text").attr("class", "g-count").attr("x", geo.m.left).attr("y", geo.m.top + (geo.narrow ? 30 : 44));
  t.append("tspan").attr("class", "g-count-n").text(n);
  t.append("tspan").attr("class", "g-count-unit").attr("dx", 8).text(n === 1 ? "musical" : "musicals");
}

export function drawCityLabels(g, rows) {
  g.selectAll("*").remove();
  for (const row of rows) {
    const t = g.append("text").attr("class", "g-city")
      .attr("x", row.labelX).attr("y", row.labelY).attr("text-anchor", row.anchor);
    t.append("tspan").text(`${row.label} `);
    t.append("tspan").attr("class", "g-city-n").text(row.items.length);
  }
}

// Notes beside named shows: [{ id, text, dx, dy, anchor }]. A note with a
// negative dy sits above the mark. They fade in once the marks have settled.
export function drawNotes(g, list, byId, { delay, dur }) {
  g.selectAll("*").remove();
  for (const a of list || []) {
    const d = byId.get(a.id);
    if (!d || !d.shown) continue;
    g.append("text").attr("class", "note")
      .attr("x", d.tx + (a.dx ?? 10)).attr("y", d.ty + (a.dy ?? 4) + (a.dy < 0 ? -d.hh + 4 : 0))
      .attr("text-anchor", a.anchor || "start")
      .style("opacity", 0)
      .text(a.text)
      .transition().delay(delay).duration(dur / 3).style("opacity", 1);
  }
}
