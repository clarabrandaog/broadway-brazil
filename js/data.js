// Loads the two JSON files and derives everything the views need.
// Nothing here is stored back: lag, status and positions are computed on load.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Coverage ends in December 2026; waits for unopened shows are counted to here.
export const NOW_YEAR = 2026;

export const VENUE_GROUPS = ["Broadway", "Off-Broadway", "West End & elsewhere"];

export const PERIODS = [
  { id: "pre", label: "Before 1999", from: -Infinity, to: 1998 },
  { id: "mid", label: "1999–2009", from: 1999, to: 2009 },
  { id: "now", label: "2010–2026", from: 2010, to: 2026 },
];

function venueGroup(venue) {
  if (venue === "Broadway") return "Broadway";
  if (venue === "Off-Broadway") return "Off-Broadway";
  return "West End & elsewhere";
}

function isLeap(y) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

// A date as an interval on a fractional-year axis, so a year-only date is
// drawn as a whole year and never as a point on 1 January.
export function parseDate(str, precision) {
  if (!str) return null;
  const [y, m, d] = str.split("-").map(Number);
  const prec = precision || (d ? "day" : m ? "month" : "year");
  let t0, t1;
  if (prec === "day") {
    const start = Date.UTC(y, 0, 1);
    const doy = (Date.UTC(y, m - 1, d) - start) / 864e5;
    const len = isLeap(y) ? 366 : 365;
    t0 = y + doy / len;
    t1 = y + (doy + 1) / len;
  } else if (prec === "month") {
    t0 = y + (m - 1) / 12;
    t1 = y + m / 12;
  } else {
    t0 = y;
    t1 = y + 1;
  }
  return { year: y, month: m || null, day: d || null, precision: prec, t0, t1, t: (t0 + t1) / 2 };
}

export function formatDate(date) {
  if (!date) return "—";
  if (date.precision === "day") return `${date.day} ${MONTHS[date.month - 1]} ${date.year}`;
  if (date.precision === "month") return `${MONTHS[date.month - 1]} ${date.year}`;
  return `${date.year} (year only)`;
}

export function periodOf(year) {
  return PERIODS.find((p) => year >= p.from && year <= p.to);
}

function splitProducers(producer) {
  if (!producer) return [];
  return producer.split(" / ").map((s) => s.trim()).filter(Boolean);
}

export async function loadData() {
  const [shows, productions] = await Promise.all([
    d3.json("data/shows.json"),
    d3.json("data/productions.json"),
  ]);

  const byShow = d3.group(productions, (p) => p.show_id);

  // One crossing per show: its first Brazilian production.
  const crossings = shows.map((show) => {
    const prods = (byShow.get(show.id) || []).slice().sort((a, b) => a.production_number - b.production_number);
    const first = prods.find((p) => p.production_number === 1) || prods[0];
    const opened = parseDate(first.opened, first.opened_precision);
    const announced = parseDate(first.announced, first.announced_precision);
    const status = opened ? "opened" : "announced";
    const landing = opened || announced; // where the line meets the Brazil shore
    const decade = Math.floor(landing.year / 10) * 10;

    return {
      id: show.id,
      show,
      production: first,
      later: prods.filter((p) => p !== first),
      title: show.title,
      titlePt: first.title_pt,
      venue: show.origin_venue,
      venueGroup: venueGroup(show.origin_venue),
      originYear: show.origin_year,
      firstStagedYear: show.first_staged_year,
      opened,
      announced,
      landing,
      status,
      decade,
      city: first.city || "Unknown",
      theatre: first.theatre,
      producer: first.producer,
      producers: splitProducers(first.producer),
      translator: first.translator,
      notes: first.notes,
      sources: first.sources || [],
    };
  });

  return { shows, productions, crossings };
}

// Years from the chosen origin point to the Brazilian opening, whole years.
export function lagOf(c, basis) {
  const start = basis === "first_staged" ? c.firstStagedYear : c.originYear;
  const end = c.opened ? c.opened.year : null;
  return end === null ? null : end - start;
}

export function originOf(c, basis) {
  return basis === "first_staged" ? c.firstStagedYear : c.originYear;
}
