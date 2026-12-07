// The story chart. One mark per show that opened in Brazil, and the same
// marks all the way through: a single show, then a pile by year that grows,
// then each mark rising to its wait, then the marks sorting into cities.
//
// renderStoryChart(container, crossings, { height }) -> { scene(spec) }
// A scene spec (see sections/story/scenes.js):
//   layout    "one" | "pile" | "arcs" | "wait" | "cities"
//             ("wait", each show as a dot at the height of its wait, is not
//             used by the story right now but kept for later)
//   show      which shows are on the chart (a test on a crossing)
//   lit       which of those are bright; the rest are dimmed
//   outline   ids of shows drawn with a ring
//   notes     labels beside named shows; on the arcs, each labelled show
//             also gets its playbill, unless its note says playbill: false
//   medians   write the typical wait per period ("arcs" and "wait")
//   bare      hide marks, arc and axis (the playbill can still show)
//   playbill  "large" | "arc" (layout "one" only)
//   years     zoom the arcs onto a range of years, e.g. [2007, 2027] ("arcs" only)
//   focus     a period id ("pre" | "mid" | "now") to box and pick out ("arcs" only)
//   waiting   draw the shows announced but not opened, as dashed arcs up to
//             today: true for all, or a list of show ids; a note names one
//             as "waiting:<id>" ("arcs" only)
//   productions  ids of later productions to draw as extra arcs, e.g.
//             ["les-miserables-2"]; a note can name one by that id ("arcs" only)

import { valuesByPeriod, venueKey, periodOf, NOW_YEAR } from "../../data/crossings.js";
import { prefersReducedMotion } from "../../lib/motion.js";
import { svgFrame } from "../../components/svg-frame.js";
import { drawValueAxis } from "../../components/value-axis.js";
import { drawYearRules } from "../../components/year-axis.js";
import { drawMedianBands, drawMedianLabels, drawPeriodFocus } from "../../components/median-bands.js";
import { attachHover, pointFinder, focusHighlighter } from "../../components/hover.js";
import { crossingCard } from "../../components/crossing-card.js";
import { storyShows, storyGeometry } from "./geometry.js";
import { layoutPile, layoutWait, layoutCities, layoutArcs, arcSamples, setCircle } from "./layouts.js";
import { drawXAxis, drawCount, drawCityLabels, drawNotes, drawArcs } from "./layers.js";
import { layoutFirstShow, drawArc, arcPlaybillHeight } from "./first-show.js";
import { createPlaybill } from "./playbill.js";
import { placeThumbs, topThumbs, topBand, drawThumbs } from "./thumbs.js";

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
  const gFocus = svg.append("g").attr("class", "g-period-focus");
  const gYAxis = layer();
  const gRules = layer();
  const gMedians = layer("g-layer periods-layer");
  const gXAxis = layer("g-layer", false);
  const gCount = layer();
  const gArc = layer();
  const gCities = layer();
  const gArcs = layer("g-layer g-arcs");
  const gThumbs = layer("g-layer g-thumbs");
  const gHoverThumb = svg.append("g").attr("class", "g-thumbs");
  const gDots = svg.append("g").attr("class", "g-dots");
  const gNotes = svg.append("g").attr("class", "annotations");
  // The first show's playbill. On the arcs, playbills are thumbnails (thumbs.js):
  // the labelled show's, and the one under the pointer, at the same size.
  const playbill = createPlaybill(svg, geo, { reduced, dur: DUR });
  const thumbHeight = narrow ? 120 : 96; // taller on phones, where a small card is hard to read
  const topThumbHeight = narrow ? 150 : 190; // a step's labelled playbill, in the space above the arcs
  let thumbs = [];
  let arc = null;
  let layout = null;
  let arcMarks = gArcs.selectAll("g.g-show-arc");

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

  // Hover. Marks: the nearest lit mark, measured to its edge, so tall tickets
  // are easy to hit. Arcs: the nearest point on a lit arc; its playbill shows.
  const markFinder = pointFinder({
    reach: (pointerType) => (narrow || pointerType === "touch" ? 24 : 14),
    at: (d) => [d.tx, d.ty],
    near: (d, px, py, r) => Math.abs(d.tx - px) <= r + d.hw && Math.abs(d.ty - py) <= r + d.hh,
  });
  const arcFinder = pointFinder({ reach: (pointerType) => (narrow || pointerType === "touch" ? 16 : 8) });
  const highlightMark = focusHighlighter(gDots, dots);
  const highlight = (d) => {
    highlightMark(d);
    const onArc = layout === "arcs" ? d : null;
    gArcs.classed("has-focus", !!onArc);
    arcMarks.classed("is-focus", (e) => e === onArc);
    if (onArc) arcMarks.filter((e) => e === onArc).raise();
    // The hovered show's playbill, as large as a step's labelled one, unless
    // it already has one on the chart.
    const hovered = onArc && !thumbs.some((t) => t.d === onArc) ? placeThumbs([onArc], geo, topThumbHeight, undefined, thumbs) : [];
    drawThumbs(gHoverThumb, hovered, { delay: 0, dur: reduced ? 0 : 320 });
  };
  // A screen rectangle the tooltip keeps off; `weight` sets how much covering it costs.
  const screenRect = (n, weight) => {
    const { left, right, top, bottom, width } = n.getBoundingClientRect();
    return { left, right, top, bottom, width, weight };
  };
  attachHover(svg, {
    box: { x: 0, y: 0, width, height },
    find: (p, pointerType) => (layout === "arcs" ? arcFinder.find(p, pointerType)?.d ?? null : markFinder.find(p, pointerType)),
    highlight,
    // Dots show their playbill in the card; arcs and the first show have it on the chart.
    html: (d, full) => crossingCard(d.c, "origin", { full, playbill: layout !== "arcs" && layout !== "one" }),
    // The tooltip never covers a playbill: the arcs' thumbnails (there only
    // while shown) or the first show's (when it is not faded out).
    // Step text is avoided too, but a playbill is never the one to give way.
    avoid: () => [
      ...[
        ...svg.selectAll(".g-thumb-card").nodes(),
        ...svg.selectAll(".g-playbill").filter(function () { return +getComputedStyle(this).opacity > 0.05; }).nodes(),
      ].map((n) => screenRect(n, 1e4)),
      ...[...document.querySelectorAll(".step-card")].map((n) => screenRect(n, 1)),
    ].filter((r) => r.width > 0 && r.bottom > 0 && r.top < window.innerHeight),
  });

  // Sets positions for the scene's layout and draws its axis and labels.
  // Extra arcs a scene asks for: later productions (`productions`, by
  // production id), and with `waiting`, the shows announced for Brazil but
  // not opened (all of them, or a list of show ids), as an arc from its
  // premiere up to today (key "waiting:<id>").
  // Each is { c, key, year, lag }; they are drawn and labelled like a show's
  // arc, but are not marks and cannot be hovered.
  const announcedShows = crossings.filter((c) => c.status === "announced");
  function extraArcs({ productions = [], waiting = false }) {
    const later = productions.flatMap((id) => {
      const d = shows.find((e) => e.c.later.some((p) => p.id === id));
      const year = d && parseInt(d.c.later.find((p) => p.id === id).opened, 10);
      return year ? [{ c: d.c, key: id, year, lag: year - d.c.originYear, shown: true, on: true }] : [];
    });
    const still = waiting
      ? announcedShows.filter((c) => waiting === true || waiting.includes(c.id)).map((c) => ({ c, key: `waiting:${c.id}`, year: NOW_YEAR, lag: NOW_YEAR - c.originYear, shown: true, on: true, waiting: true }))
      : [];
    return [...later, ...still];
  }

  function arrange(spec, extras) {
    if (spec.layout === "one") {
      const d = shows.find((e) => e.shown);
      const { xs, line, ticks, keyTicks } = layoutFirstShow(shows, geo, d);
      arc = drawArc(gArc, geo, d, xs, line);
      drawXAxis(gXAxis, geo, DUR, { xs, ticks, keyTicks, mid: 0.5, line });
    } else if (spec.layout === "pile") {
      layoutPile(shows, geo);
      drawXAxis(gXAxis, geo, DUR, { xs: x, ticks: narrow ? PILE_TICKS.narrow : PILE_TICKS.wide });
    } else if (spec.layout === "arcs") {
      // A step with a labelled show keeps the top of the chart for its playbill.
      const ceiling = (spec.notes || []).some((n) => n.playbill !== false) ? topBand(topThumbHeight) : 0;
      const { xs, ticks } = layoutArcs([...shows, ...extras], geo, spec.years, ceiling);
      drawXAxis(gXAxis, geo, DUR, { xs, ticks });
      return xs;
    } else if (spec.layout === "wait") {
      layoutWait(shows, geo);
      drawXAxis(gXAxis, geo, DUR, { xs: x, ticks: narrow ? WAIT_TICKS.narrow : WAIT_TICKS.wide });
    } else if (spec.layout === "cities") {
      drawCityLabels(gCities, layoutCities(shows, geo));
      drawXAxis(gXAxis, geo, DUR, { xs: x, ticks: [] });
    }
    return x;
  }

  function scene(spec) {
    const show = spec.show || (() => true);
    const lit = spec.lit || show;
    const wasShown = new Map(shows.map((d) => [d, d.shown]));
    shows.forEach((d) => { d.shown = show(d.c); d.on = d.shown && lit(d.c); });

    layout = spec.layout;
    highlight(null);
    // Marks leaving the chart fade out where they are, instead of flying to
    // positions the new layout gives them off to the side.
    const before = new Map(shows.map((d) => [d, { tx: d.tx, ty: d.ty, hw: d.hw, hh: d.hh, rx: d.rx }]));
    const extras = layout === "arcs" ? extraArcs(spec) : [];
    const arcShows = [...shows, ...extras];
    const xs = arrange(spec, extras);
    shows.forEach((d) => { if (wasShown.get(d) && !d.shown) Object.assign(d, before.get(d)); });
    drawCount(gCount, geo, shows.filter((d) => d.shown).length);
    // While one period is picked out (`focus`), every period keeps its median.
    const pool = shows.filter((d) => (spec.focus ? d.shown : d.on));
    const groups = valuesByPeriod(pool, (d) => d.year, (d) => d.lag);
    groups.forEach((gr) => { gr.from = d3.min(pool.filter((d) => periodOf(d.year) === gr.period), (d) => d.year); });
    const labels = layout === "arcs" ? drawMedianLabels(gMedians, { groups, x: xs, top: m.top, focus: spec.focus }) : [];
    const focused = layout === "arcs" && groups.find((gr) => gr.period.id === spec.focus && gr.values.length);
    drawPeriodFocus(gFocus, {
      span: focused ? [focused.from, focused.period.to] : null,
      label: labels.find((l) => l.id === spec.focus),
      x: xs, y1: m.top - 6, y2: base + 28, dur: DUR,
    });
    if (layout !== "arcs") drawMedianBands(gMedians, { groups, x, y, top: m.top, narrow });
    if (spec.layout === "one") playbill.setShow(shows.find((d) => d.shown).c);
    playbill.move(spec.playbill || null, arc, arcPlaybillHeight(geo));

    // Which layers this layout uses.
    fade(gArc, spec.layout === "one" && !spec.bare);
    gXAxis.transition().duration(DUR / 2).style("opacity", spec.bare ? 0 : 1);
    fade(gRules, spec.layout === "pile" || spec.layout === "wait");
    fade(gArcs, spec.layout === "arcs");
    fade(gThumbs, spec.layout === "arcs");
    fade(gYAxis, spec.layout === "wait");
    fade(gMedians, (spec.layout === "wait" || spec.layout === "arcs") && !!spec.medians);
    fade(gCount, spec.layout === "pile");
    fade(gCities, spec.layout === "cities");
    // Named, so it runs alongside the baseline's move instead of cancelling it.
    gXAxis.select(".baseline").transition("fade").duration(DUR / 2).style("opacity", spec.layout === "cities" ? 0 : 1);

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
    if (layout === "arcs") {
      arcMarks = drawArcs(gArcs, arcShows, { dur: DUR, delay: () => DUR * 0.5 });
      // A labelled arc is drawn heavier, so its label and playbill point at it.
      const labelled = new Set((spec.notes || []).map((n) => n.id));
      arcMarks.classed("is-noted", (d) => labelled.has(d.key || d.c.id));
      arcMarks.filter(".is-noted").raise();
    }
    // The labelled musical of each step shows its playbill, with the label above it.
    // (A note with `playbill: false` is a label only.)
    const noted = new Set((spec.notes || []).filter((n) => n.playbill !== false).map((n) => n.id));
    if (layout === "arcs") {
      const litArcs = arcShows.filter((d) => d.on);
      const labelled = litArcs.filter((d) => noted.has(d.key || d.c.id));
      const top = topThumbs(labelled, geo, { lit: litArcs, maxH: topThumbHeight, minH: thumbHeight });
      const rest = labelled.filter((d) => !top.some((t) => t.d === d));
      thumbs = [...top, ...placeThumbs(rest, geo, thumbHeight, noted, top)];
    } else thumbs = [];
    drawThumbs(gThumbs, thumbs, { delay: DUR * 1.4, dur: DUR });
    for (const t of thumbs) {
      t.d.noteX = t.x;
      t.d.noteY = t.y - t.h / 2;
    }
    drawNotes(gNotes, spec.notes, new Map([...byId, ...extras.map((e) => [e.key, e])]), { delay: settle * 0.8, dur: DUR, atArcTop: layout === "arcs" });

    const hoverable = spec.bare ? [] : shows.filter((d) => d.on);
    markFinder.set(hoverable);
    arcFinder.set(layout === "arcs" ? hoverable.flatMap(arcSamples) : []);
    return api;
  }

  // For the colour key: how many shows of each venue the step shows and lights.
  function venueCounts() {
    const counts = {};
    for (const d of shows) {
      if (!d.shown) continue;
      const n = (counts[venueKey(d.c)] ||= { shown: 0, lit: 0 });
      n.shown++;
      if (d.on) n.lit++;
    }
    return counts;
  }
  // Picks out one venue's shows (null for all), for the colour key's hover.
  function focusVenue(key) {
    svg.attr("data-venue-focus", key || null);
  }

  const api = { scene, venueCounts, focusVenue };
  return api;
}
