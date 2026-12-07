// What the reader has chosen in the explorer: filters, how the wait is
// measured, and how rows are grouped. Controls change it; charts read it.

export const state = {
  decade: "all",
  city: "all",
  venue: "all",
  basis: "origin", // "origin" | "first_staged"
  group: "producer", // rows in Who brings them: "producer" | "city"
};

export function matches(c) {
  if (state.decade !== "all" && c.decade !== +state.decade) return false;
  if (state.city !== "all" && c.city !== state.city) return false;
  if (state.venue !== "all" && c.venueGroup !== state.venue) return false;
  return true;
}

export function resetFilters() {
  state.decade = state.city = state.venue = "all";
}
