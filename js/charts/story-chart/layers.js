// The story chart's supporting layers: the year axis, the running count,
// city labels and notes. Each draws into its own <g>.

import { isKeyYear } from "../../components/year-axis.js";
import { venueKey } from "../../data/crossings.js";
import { arcPath } from "./layouts.js";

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
// negative dy sits above the mark. With `atArcTop`, notes hang from the top
// of the show's arc instead. They fade in once the marks have settled.
export function drawNotes(g, list, byId, { delay, dur, atArcTop = false }) {
  g.selectAll("*").remove();
  for (const a of list || []) {
    const d = byId.get(a.id);
    if (!d || !d.shown) continue;
    const x = atArcTop ? d.noteX : d.tx;
    const y = atArcTop ? d.noteY : d.ty + (a.dy < 0 ? -d.hh + 4 : 0);
    g.append("text").attr("class", "note")
      .attr("x", x + (a.dx ?? 10)).attr("y", y + (a.dy ?? 4))
      .attr("text-anchor", a.anchor || "start")
      .style("opacity", 0)
      .text(a.text)
      .transition().delay(delay).duration(dur / 3).style("opacity", 1);
  }
}

// One arc per show, from its home opening to its Brazilian one, with a small
// ring at the home end. Lit arcs are drawn in their venue colour; the rest
// stay faint. Arcs drawn for the first time grow from home to Brazil; arcs
// already there reshape (when the chart zooms); arcs no longer shown fade out.
export function drawArcs(g, shows, { dur, delay }) {
  // A later production's arc (`key`) sits beside its show's own.
  const arcs = g.selectAll("g.g-show-arc").data(shows.filter((d) => d.shown), (d) => d.key || d.c.id)
    .join(
      (enter) => {
        const a = enter.append("g").attr("class", (d) => `g-show-arc venue-${venueKey(d.c)}`);
        a.append("path").attr("class", "g-show-arc-line");
        a.append("circle").attr("class", "g-show-arc-origin").attr("r", 2.5);
        return a;
      },
      (update) => update,
      (exit) => exit.transition("arc").duration(dur / 2).style("opacity", 0).remove(),
    );
  arcs.interrupt("arc").style("opacity", null);
  arcs.classed("is-on", (d) => d.on).classed("is-off", (d) => !d.on).classed("is-waiting", (d) => !!d.waiting);
  const reshape = (sel) => sel.transition("arc").duration(dur).ease(d3.easeCubicInOut);
  arcs.select("circle").each(function (d) {
    const c = d3.select(this);
    if (c.attr("cx") === null) c.attr("cx", d.arc.x0).attr("cy", d.arc.y0);
    else reshape(c).attr("cx", d.arc.x0).attr("cy", d.arc.y0);
  });
  arcs.select("path")
    .each(function (d) {
      if (this.dataset.drawn) {
        reshape(d3.select(this)).attr("d", arcPath(d.arc));
        return;
      }
      d3.select(this).attr("d", arcPath(d.arc));
      this.dataset.drawn = "1";
      // A show still waiting is dashed, so it fades in instead of growing.
      if (d.waiting) {
        d3.select(this).style("opacity", 0).transition().delay(delay(d)).duration(dur).style("opacity", 1)
          .on("end", function () { d3.select(this).style("opacity", null); });
        return;
      }
      // Grow along its length, after the marks have landed.
      const len = this.getTotalLength();
      d3.select(this).attr("stroke-dasharray", `${len} ${len}`).attr("stroke-dashoffset", len)
        .transition().delay(delay(d)).duration(dur * 1.2).ease(d3.easeCubicInOut)
        .attr("stroke-dashoffset", 0)
        .on("end", function () { d3.select(this).attr("stroke-dasharray", null); });
    });
  arcs.filter((d) => d.on).raise();
  return arcs;
}
