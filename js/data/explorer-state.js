// What the reader has chosen in the explorer: filters and how the wait is
// measured. Controls change it; charts read it.

export const state = {
  decade: "all",
  city: "all",
  venue: "all",
  // Waits count from the original run. The charts can also count from the
  // first staging ("first_staged"), but the reader no longer has that switch.
  basis: "origin",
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
