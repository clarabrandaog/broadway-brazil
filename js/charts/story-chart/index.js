// The story chart. One mark per show that opened in Brazil, and the same
// marks all the way through: a single show, then a pile by year that grows,
// then each mark rising to its wait, then the marks sorting into cities.
//
// renderStoryChart(container, crossings, { height }) -> { scene(spec) }
// A scene spec (see sections/story/scenes.js):
//   layout    "one" | "pile" | "wait" | "cities"
//   show      which shows are on the chart (a test on a crossing)
//   lit       which of those are bright; the rest are dimmed
//   outline   ids of shows drawn with a ring
//   notes     labels beside named shows
//   medians   draw the typical wait per period ("wait" only)
//   bare      hide marks, arc and axis (the playbill can still show)
//   playbill  "large" | "arc" (layout "one" only)

import { valuesByPeriod, venueKey } from "../../data/crossings.js";
import { prefersReducedMotion } from "../../lib/motion.js";
import { STORY_PLAYBILL } from "../../config/images.js";
import { svgFrame } from "../../components/svg-frame.js";
import { drawValueAxis } from "../../components/value-axis.js";
import { drawYearRules } from "../../components/year-axis.js";
import { drawMedianBands } from "../../components/median-bands.js";
import { attachHover, pointFinder, focusHighlighter } from "../../components/hover.js";
import { crossingCard } from "../../components/crossing-card.js";
import { storyShows, storyGeometry } from "./geometry.js";
import { layoutPile, layoutWait, layoutCities, setCircle } from "./layouts.js";
import { drawXAxis, drawCount, drawCityLabels, drawNotes } from "./layers.js";
import { layoutFirstShow, drawArc, arcPlaybillHeight } from "./first-show.js";
import { createPlaybill } from "./playbill.js";

const PILE_TICKS = { wide: [1960, 1970, 1980, 1990, 2000, 2010, 2020, 2026], narrow: [1960, 1980, 2000, 2010, 2026] };
const WAIT_TICKS = { wide: PILE_TICKS.wide, narrow: [1960, 1980, 2000, 2026] };

export function renderStoryChart(container, crossings, opts = {}) {
  const width = container.clientWidth;
  const height = opts.height || Math.round(width * 0.7);
  const shows = storyShows(crossings);
  const byId = new Map(shows.map((d) => [d.c.id, d]));
  const geo = storyGeometry(width, height, shows);
  const { narrow, m, base, x, y } = geo;
  const reduced = prefersReducedMotion();
  const DUR = reduced ? 0 : 900;

  const svg = svgFrame(container, {
    width, height,
    label: "Each dot is a musical from Broadway, Off-Broadway or the West End staged in Brazil.",
  });

  // Layers, back to front
  const layer = (cls = "g-layer", hidden = true) => svg.append("g").attr("class", cls).style("opacity", hidden ? 0 : null);
  const gYAxis = layer();
  const gRules = layer();
  const gMedians = layer("g-layer periods-layer");
  const gXAxis = layer("g-layer", false);
  const gCount = layer();
  const gArc = layer();
  const gCities = layer();
  const gDots = svg.append("g").attr("class", "g-dots");
  const gNotes = svg.append("g").attr("class", "annotations");
  const playbill = createPlaybill(svg, geo, STORY_PLAYBILL, { reduced, dur: DUR });
  let arc = null;

  const fade = (g, on) => g.transition().duration(DUR / 2).style("opacity", on ? 1 : 0);

  // These never change between scenes.
  drawYearRules(gRules, { x, y1: m.top, y2: base });
  drawValueAxis(gYAxis, {
    y, ticks: y.ticks(narrow ? 5 : 8), x1: m.left, x2: width - m.right, labelX: m.left - 8,
    title: "Years waited since the original run", titleY: m.top - 14,
  });

  // Marks start hidden at the top, so they fall into place when first shown.
  shows.forEach((d) => { d.tx = x(d.year + 0.5); d.ty = m.top; setCircle(d, geo.r); d.shown = false; d.on = false; });
  const dots = gDots.selectAll("g").data(shows, (d) => d.c.id).join("g")
    .attr("class", (d) => `g-dot venue-${venueKey(d.c)}`)
    .style("opacity", 0);
  const rects = dots.append("rect").attr("class", "mark exact")
    .attr("x", (d) => d.tx - d.hw).attr("y", (d) => d.ty - d.hh)
    .attr("width", (d) => 2 * d.hw).attr("height", (d) => 2 * d.hh).attr("rx", (d) => d.rx);

  // Hover: the nearest lit mark, measured to its edge, so tall tickets are easy to hit.
  const finder = pointFinder({
    reach: (pointerType) => (narrow || pointerType === "touch" ? 24 : 14),
    at: (d) => [d.tx, d.ty],
    near: (d, px, py, r) => Math.abs(d.tx - px) <= r + d.hw && Math.abs(d.ty - py) <= r + d.hh,
  });
  attachHover(svg, {
    box: { x: 0, y: 0, width, height },
    find: finder.find,
    highlight: focusHighlighter(gDots, dots),
    html: (d) => crossingCard(d.c, "origin"),
  });

  // Sets positions for the scene's layout and draws its axis and labels.
  function arrange(spec) {
    if (spec.layout === "one") {
      const d = shows.find((e) => e.shown);
      const { xs, line, ticks, keyTicks } = layoutFirstShow(shows, geo, d);
      arc = drawArc(gArc, geo, d, xs, line);
      drawXAxis(gXAxis, geo, DUR, { xs, ticks, keyTicks, mid: 0.5, line });
    } else if (spec.layout === "pile") {
      layoutPile(shows, geo);
      drawXAxis(gXAxis, geo, DUR, { xs: x, ticks: narrow ? PILE_TICKS.narrow : PILE_TICKS.wide });
    } else if (spec.layout === "wait") {
      layoutWait(shows, geo);
      drawXAxis(gXAxis, geo, DUR, { xs: x, ticks: narrow ? WAIT_TICKS.narrow : WAIT_TICKS.wide });
    } else if (spec.layout === "cities") {
      drawCityLabels(gCities, layoutCities(shows, geo));
      drawXAxis(gXAxis, geo, DUR, { xs: x, ticks: [] });
    }
  }

  function scene(spec) {
    const show = spec.show || (() => true);
    const lit = spec.lit || show;
    const wasShown = new Map(shows.map((d) => [d, d.shown]));
    shows.forEach((d) => { d.shown = show(d.c); d.on = d.shown && lit(d.c); });

    arrange(spec);
    drawCount(gCount, geo, shows.filter((d) => d.shown).length);
    drawMedianBands(gMedians, {
      groups: valuesByPeriod(shows.filter((d) => d.on), (d) => d.year, (d) => d.lag),
      x, y, top: m.top, narrow,
    });
    playbill.move(spec.playbill || null, arc, arcPlaybillHeight(geo));

    // Which layers this layout uses.
    fade(gArc, spec.layout === "one" && !spec.bare);
    gXAxis.transition().duration(DUR / 2).style("opacity", spec.bare ? 0 : 1);
    fade(gRules, spec.layout === "pile" || spec.layout === "wait");
    fade(gYAxis, spec.layout === "wait");
    fade(gMedians, spec.layout === "wait" && !!spec.medians);
    fade(gCount, spec.layout === "pile");
    fade(gCities, spec.layout === "cities");
    gXAxis.select(".baseline").transition().duration(DUR / 2).style("opacity", spec.layout === "cities" ? 0 : 1);

    // Newly shown marks drop in, earliest first; the rest move together.
    const arriving = shows.filter((d) => d.shown && !wasShown.get(d));
    const order = new Map(arriving.map((d, i) => [d, i]));
    const stagger = arriving.length > 1 && DUR ? Math.min(14, 700 / arriving.length) : 0;
    const delay = (d) => (order.has(d) ? order.get(d) * stagger : 0);
    const outlined = new Set(spec.outline || []);

    dots.classed("is-ring", (d) => outlined.has(d.c.id))
      .transition().duration(DUR).delay(delay).ease(d3.easeCubicInOut)
      .style("opacity", (d) => (!d.shown || spec.bare ? 0 : d.on ? 1 : 0.16));
    rects.transition().duration(DUR).delay(delay).ease(d3.easeCubicInOut)
      .attr("x", (d) => d.tx - d.hw)
      .attr("y", (d) => d.ty - d.hh)
      .attr("width", (d) => 2 * d.hw)
      .attr("height", (d) => 2 * d.hh)
      .attr("rx", (d) => d.rx);
    dots.filter((d) => d.on).raise();

    const settle = DUR + arriving.length * stagger;
    drawNotes(gNotes, spec.notes, byId, { delay: settle * 0.8, dur: DUR });

    finder.set(spec.bare ? [] : shows.filter((d) => d.on));
    return api;
  }

  const api = { scene };
  return api;
}
