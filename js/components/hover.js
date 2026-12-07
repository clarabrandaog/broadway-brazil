// Hover and pin for any chart. A transparent rect over the plot catches the
// pointer; a finder returns the mark nearest to it (or null); a highlighter
// styles it; the tooltip shows its card.

import { showTooltip, pinTooltip, hideTooltip, isPinned } from "./tooltip.js";

// box: the area that listens, in SVG units.
// find([x, y], pointerType) -> item or null
// highlight(item or null)
// html(item, full) -> tooltip content: short on hover, full when pinned
// avoid() -> screen rectangles the tooltip must never cover (optional)
export function attachHover(svg, { box, find, highlight, html, avoid = () => [] }) {
  let active = null;
  let pinnedItem = null;

  const set = (item) => {
    if (item === active) return;
    active = item;
    highlight(item);
  };

  svg.append("rect")
    .attr("class", "hit")
    .attr("x", box.x).attr("y", box.y).attr("width", box.width).attr("height", box.height)
    .on("pointermove", (event) => {
      if (event.pointerType === "touch" || isPinned()) return;
      const item = find(d3.pointer(event, svg.node()), event.pointerType);
      set(item);
      if (item) showTooltip(html(item, false), event.clientX, event.clientY, avoid(), html(item, true));
      else hideTooltip(false);
    })
    .on("pointerleave", () => {
      if (isPinned()) return;
      set(null);
      hideTooltip(false);
    })
    .on("click", (event) => {
      const item = find(d3.pointer(event, svg.node()), event.pointerType);
      if (!item || item === pinnedItem) {
        pinnedItem = null;
        hideTooltip();
        set(null);
        return;
      }
      pinnedItem = item;
      set(item);
      pinTooltip(html(item, true), event.clientX, event.clientY, avoid(), () => {
        pinnedItem = null;
        set(null);
      });
    });
}

// Finds the nearest of a set of points (Delaunay), if it is within reach.
//   reach(pointerType) -> how far away still counts, in px
//   at(d) -> [x, y] of a point
//   near(d, px, py, reach) -> whether the pointer is close enough to d
const withinRadius = (at) => (d, px, py, r) => {
  const [x, y] = at(d);
  return Math.hypot(x - px, y - py) <= r;
};

export function pointFinder({ reach, at = (d) => [d.x, d.y], near = withinRadius(at) }) {
  let points = [];
  let delaunay = null;
  return {
    set(list) {
      points = list;
      delaunay = points.length ? d3.Delaunay.from(points, (d) => at(d)[0], (d) => at(d)[1]) : null;
    },
    find([px, py], pointerType) {
      if (!points.length) return null;
      const d = points[delaunay.find(px, py)];
      return near(d, px, py, reach(pointerType)) ? d : null;
    },
  };
}

// Dims every mark but the one in focus.
//   group: the selection holding the marks; marks: one <g> per mark.
//   same(a, b): whether two marks are the same show (co-productions repeat).
export function focusHighlighter(group, marks, { same = (a, b) => a === b, raise = true } = {}) {
  return (d) => {
    group.classed("has-focus", !!d);
    marks.classed("is-focus", (e) => !!d && same(e, d));
    if (d && raise) marks.filter((e) => e === d).raise();
  };
}
