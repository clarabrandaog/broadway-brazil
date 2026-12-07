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
