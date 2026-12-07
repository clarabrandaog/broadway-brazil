// The mark for one show, which also says how precisely its date is known:
//   a dot when the month or day is known,
//   a capsule the width of the year when only the year is known,
//   a dashed ring for a show announced but never opened.
// Colour comes from CSS, through the classes markClass() puts on the mark's group.

import { venueKey } from "../data/crossings.js";

// Classes for the <g> that holds a show's mark, e.g. "dot venue-broadway status-opened".
export function markClass(c, base) {
  return `${base} venue-${venueKey(c)} status-${c.status}`;
}

// Appends the right shape to `sel`, centred on (cx, cy).
// cls: the CSS class family ("mark" in scatter plots, "landing" on the shores).
export function appendShowMark(sel, c, { cx, cy, cls = "mark", exactR, ghostR, yearWidth, yearHeight }) {
  if (c.status === "announced") {
    return sel.append("circle").attr("class", `${cls} ghost`).attr("cx", cx).attr("cy", cy).attr("r", ghostR);
  }
  if (c.opened.precision === "year") {
    return sel.append("rect").attr("class", `${cls} year`)
      .attr("x", cx - yearWidth / 2).attr("y", cy - yearHeight / 2)
      .attr("width", yearWidth).attr("height", yearHeight).attr("rx", yearHeight / 2);
  }
  return sel.append("circle").attr("class", `${cls} exact`).attr("cx", cx).attr("cy", cy).attr("r", exactR);
}
