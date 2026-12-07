// Layouts for the story chart. Each sets every show's target position and
// shape; the chart then animates the marks there.
// Every mark is a rounded rect, so a ticket can turn into a dot:
//   d.tx, d.ty  centre;  d.hw, d.hh  half width and height;  d.rx  corner radius.

export function setCircle(d, radius) {
  d.hw = d.hh = d.rx = radius;
}

// Tickets stacked by year. Hidden shows wait above their column, ready to drop in.
export function layoutPile(shows, geo, xs = geo.x) {
  const { base, m, binW, binOf, tW, tH, gap } = geo;
  const stacks = new Map();
  for (const d of shows) {
    const b = binOf(d.year);
    const k = stacks.get(b) || 0;
    if (d.shown) stacks.set(b, k + 1);
    d.tx = xs(b + binW / 2);
    d.ty = d.shown ? base - 1 - tH / 2 - k * (tH + gap) : m.top - 10;
    d.hw = tW / 2;
    d.hh = tH / 2;
    d.rx = Math.min(4, tW / 2);
  }
}

// Dots at their opening year and wait. Shows with the same year and wait sit side by side.
export function layoutWait(shows, geo) {
  const { x, y, narrow, r, step, colW, binW } = geo;
  for (const g of d3.group(shows, (d) => `${d.year}|${d.lag}`).values()) {
    g.forEach((d, i) => {
      d.tx = x(d.year + 0.5) + (i - (g.length - 1) / 2) * Math.min(step, colW / binW);
      d.ty = y(d.lag);
      setCircle(d, narrow ? Math.min(r, 3.5) : Math.min(r, 4.5));
    });
  }
}

export const CITY_ROWS = [
  { id: "São Paulo", label: "São Paulo" },
  { id: "Rio de Janeiro", label: "Rio de Janeiro" },
  { id: "other", label: "Other cities" },
  { id: "Unknown", label: "City not recorded" },
];

const cityRowOf = (d) => {
  const c = d.c.city;
  return c === "São Paulo" || c === "Rio de Janeiro" || c === "Unknown" ? c : "other";
};

// Dots in rows by city, three deep. Returns the rows with where each label goes.
export function layoutCities(shows, geo) {
  const { narrow, m, height } = geo;
  const rr = narrow ? 3.5 : 4.5;
  const s = 2 * rr + 1.5;
  const perCol = 3;
  const labelW = narrow ? 0 : 150;
  const labelH = narrow ? 18 : 0;
  const rowH = perCol * s + labelH + (narrow ? 14 : 22);
  const top = Math.max(m.top, (height - CITY_ROWS.length * rowH) / 2);
  const rows = CITY_ROWS.map((row, i) => ({ ...row, items: shows.filter((d) => cityRowOf(d) === row.id), y0: top + i * rowH + labelH }));
  for (const row of rows) {
    row.items.forEach((d, i) => {
      d.tx = m.left + labelW + rr + Math.floor(i / perCol) * s;
      d.ty = row.y0 + rr + (i % perCol) * s;
      setCircle(d, rr);
    });
    // On phones the label sits above the row; otherwise to its left.
    row.labelX = narrow ? m.left : m.left + labelW - 12;
    row.labelY = narrow ? row.y0 - 6 : row.y0 + (perCol * s) / 2 + 4;
    row.anchor = narrow ? "start" : "end";
  }
  return rows;
}

// Every show as an arc, like the first scene: from the year it opened at
// home to the year it opened in Brazil. The arc's height grows with its
// width, so longer waits rise higher. The mark sits at the Brazilian end.
// Sets d.arc = { x0, x1, y0, h } and the note anchor at the arc's top.
// Returns the scale and year ticks for the axis.
export const ARC_YEARS = [1930, 2027];
const ARC_TICKS = {
  wide: [1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020, 2026],
  narrow: [1930, 1960, 2000, 2026],
};
const ARC_HEADROOM = 56; // room above the tallest arc for the period labels

// Year labels for a zoomed-in range: every 2 years (4 on phones), and the last year.
function zoomTicks([from, to], narrow) {
  const every = narrow ? 4 : 2;
  const ticks = d3.range(Math.ceil(from / every) * every, to, every).filter((t) => t < to - 1 - every / 2);
  return [...ticks, to - 1];
}

// `years` zooms in on a range, e.g. [2007, 2027]: arcs keep their shape, so
// short waits grow wider and taller, unless the longest shown arc would no
// longer fit, in which case all flatten together.
// `ceiling`: the highest y an arc may reach (to keep a band free at the top).
export function layoutArcs(shows, geo, years = ARC_YEARS, ceiling = 0) {
  const { width, m, base, narrow } = geo;
  const range = [m.left, width - m.right];
  const full = d3.scaleLinear().domain(ARC_YEARS).range(range);
  const xa = d3.scaleLinear().domain(years).range(range);
  const rr = narrow ? 2.5 : 3;
  const y0 = base - rr - 1;
  // One shape for every arc: height in proportion to width, scaled so the
  // longest wait just fits under the headroom. (The curve peaks at 3/4 of h.)
  const room = (y0 - Math.max(m.top + ARC_HEADROOM, ceiling)) / 0.75;
  const span = (scale) => (d) => scale(d.year + 0.5) - scale(d.c.originYear + 0.5);
  const kFull = room / d3.max(shows, span(full));
  const shown = shows.filter((d) => d.shown);
  const kShown = shown.length ? room / Math.max(1, d3.max(shown, span(xa))) : kFull;
  const k = Math.min(kFull, kShown);
  for (const d of shows) {
    const x0 = xa(d.c.originYear + 0.5);
    const x1 = xa(d.year + 0.5);
    d.arc = { x0, x1, y0, h: (x1 - x0) * k };
    d.tx = x1;
    d.ty = d.shown ? y0 : m.top - 10;
    setCircle(d, rr);
    d.noteX = (x0 + x1) / 2;
    d.noteY = y0 - 0.75 * d.arc.h;
  }
  const isFull = years[0] === ARC_YEARS[0] && years[1] === ARC_YEARS[1];
  const ticks = isFull ? (narrow ? ARC_TICKS.narrow : ARC_TICKS.wide) : zoomTicks(years, narrow);
  return { xs: xa, ticks };
}

// Points along an arc, about every 5px, for finding the arc nearest the pointer.
export function arcPath({ x0, x1, y0, h }) {
  return `M${x0},${y0} C${x0},${y0 - h} ${x1},${y0 - h} ${x1},${y0}`;
}

export function arcSamples(d) {
  const { x0, x1, y0, h } = d.arc;
  const n = Math.max(8, Math.ceil((x1 - x0 + 1.5 * h) / 5));
  return d3.range(n + 1).map((i) => {
    const t = i / n;
    const u = 1 - t;
    // Cubic Bézier with control points straight above each end.
    return { d, x: u * u * u * x0 + 3 * u * t * (u * x0 + t * x1) + t * t * t * x1, y: y0 - 3 * u * t * h };
  });
}
