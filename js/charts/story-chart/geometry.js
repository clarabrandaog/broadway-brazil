// Sizes and scales for the story chart, worked out once per draw from the
// container's width and the chosen height. Layouts and layers read them.

import { lagOf } from "../../data/crossings.js";

const FULL_YEARS = [1960, 2027];

// The shows the story chart draws: those that opened, in order of opening.
// A show's place in the pile is its Brazilian year only, never a day or month
// the data may not have.
export function storyShows(crossings) {
  return crossings
    .filter((c) => c.status === "opened")
    .map((c) => ({ c, year: c.opened.year, lag: lagOf(c) }))
    .sort((a, b) => a.c.opened.t - b.c.opened.t || a.c.title.localeCompare(b.c.title));
}

export function storyGeometry(width, height, shows) {
  const narrow = width < 600;
  const m = { top: 40, right: narrow ? 10 : 20, bottom: 40, left: narrow ? 30 : 44 };
  const base = height - m.bottom;
  const x = d3.scaleLinear().domain(FULL_YEARS).range([m.left, width - m.right]);

  // Pile columns. Narrow screens group years in pairs so marks stay legible.
  const binW = narrow ? 2 : 1;
  const binOf = (yr) => yr - (((yr - FULL_YEARS[0]) % binW) + binW) % binW;
  const colW = x(FULL_YEARS[0] + binW) - x(FULL_YEARS[0]);
  const r = Math.max(2.5, Math.min(6, colW / 2 - 0.6)); // dot radius

  // In the pile each show is a ticket: a rounded bar as wide as its column,
  // tall enough that the busiest column reaches about two thirds up the chart.
  const maxStack = d3.max(d3.rollup(shows, (v) => v.length, (d) => binOf(d.year)).values());
  const gap = 2;
  const tW = Math.max(3, colW - gap);
  const tH = Math.max(tW, Math.min(tW * 3.2, ((base - m.top - 70) * 0.85) / maxStack - gap));

  return { width, height, narrow, m, base, x, binW, binOf, colW, r, gap, tW, tH };
}
