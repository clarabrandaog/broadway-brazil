// What a "crossing" is, and the values derived from one.
// A crossing is a show's first Brazilian production, joined to its origin.

// Coverage ends in December 2026; waits for unopened shows are counted to here.
export const NOW_YEAR = 2026;

export const VENUE_GROUPS = ["Broadway", "Off-Broadway", "West End & elsewhere"];

// The three periods the story compares, by year of Brazilian opening.
export const PERIODS = [
  { id: "pre", label: "Before 2000", from: -Infinity, to: 1999 },
  { id: "mid", label: "2000–2009", from: 2000, to: 2009 },
  { id: "now", label: "2010–2026", from: 2010, to: 2026 },
];

// The years where a new period starts, drawn as rules and bold ticks.
export const KEY_YEARS = PERIODS.slice(1).map((p) => p.from);

export function venueGroup(venue) {
  if (venue === "Broadway") return "Broadway";
  if (venue === "Off-Broadway") return "Off-Broadway";
  return "West End & elsewhere";
}

// The short key used in CSS classes: "broadway", "off-broadway", "west".
export function venueKey(c) {
  return c.venueGroup.split(" ")[0].toLowerCase();
}

export function periodOf(year) {
  return PERIODS.find((p) => year >= p.from && year <= p.to);
}

// The year the wait is counted from: the original commercial run, or the
// first staging of any kind.
export function originOf(c, basis) {
  return basis === "first_staged" ? c.firstStagedYear : c.originYear;
}

// Whole years from the chosen origin to the Brazilian opening; null if it never opened.
export function lagOf(c, basis) {
  const end = c.opened ? c.opened.year : null;
  return end === null ? null : end - originOf(c, basis);
}

// Years a show that never opened has been waiting so far.
export function waitSoFar(c, basis) {
  return NOW_YEAR - originOf(c, basis);
}

// Group values by period: [{ period, values }], each list sorted low to high.
// `yearOf` gives an item's Brazilian opening year, `valueOf` the value to collect.
export function valuesByPeriod(items, yearOf, valueOf) {
  return PERIODS.map((period) => ({
    period,
    values: items.filter((d) => periodOf(yearOf(d)) === period).map(valueOf).sort(d3.ascending),
  }));
}
