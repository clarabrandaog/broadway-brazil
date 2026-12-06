// Filter state shared by every view, plus the controls that change it.

import { VENUE_GROUPS } from "./data.js";

export const state = {
  decade: "all",
  city: "all",
  venue: "all",
  basis: "origin", // "origin" | "first_staged"
};

export function matches(c) {
  if (state.decade !== "all" && c.decade !== +state.decade) return false;
  if (state.city !== "all" && c.city !== state.city) return false;
  if (state.venue !== "all" && c.venueGroup !== state.venue) return false;
  return true;
}

function fillSelect(select, options) {
  d3.select(select)
    .selectAll("option")
    .data(options)
    .join("option")
    .attr("value", (d) => d.value)
    .text((d) => d.label);
}

export function initFilters(crossings, onChange) {
  const decades = [...new Set(crossings.map((c) => c.decade))].sort((a, b) => a - b);
  fillSelect(document.getElementById("f-decade"), [
    { value: "all", label: "All decades" },
    ...decades.map((d) => ({ value: d, label: `${d}s` })),
  ]);

  const cityCounts = d3.rollup(crossings, (v) => v.length, (c) => c.city);
  const cities = [...cityCounts.keys()]
    .filter((c) => c !== "Unknown")
    .sort((a, b) => cityCounts.get(b) - cityCounts.get(a));
  fillSelect(document.getElementById("f-city"), [
    { value: "all", label: "All cities" },
    ...cities.map((c) => ({ value: c, label: c })),
    { value: "Unknown", label: "City not recorded" },
  ]);

  fillSelect(document.getElementById("f-venue"), [
    { value: "all", label: "All origins" },
    ...VENUE_GROUPS.map((v) => ({ value: v, label: v })),
  ]);

  for (const [id, key] of [["f-decade", "decade"], ["f-city", "city"], ["f-venue", "venue"]]) {
    document.getElementById(id).addEventListener("change", (e) => {
      state[key] = e.target.value;
      onChange();
    });
  }

  document.querySelectorAll("[data-basis]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.basis = btn.dataset.basis;
      document.querySelectorAll("[data-basis]").forEach((b) =>
        b.setAttribute("aria-pressed", String(b === btn))
      );
      onChange();
    });
  });

  document.getElementById("f-reset").addEventListener("click", () => {
    state.decade = state.city = state.venue = "all";
    ["f-decade", "f-city", "f-venue"].forEach((id) => (document.getElementById(id).value = "all"));
    onChange();
  });
}
