// The explorer's filter row: three selects, "Wait from", and Reset.
// Each control writes to the shared explorer state, then calls onChange.

import { VENUE_GROUPS } from "../../data/crossings.js";
import { state, resetFilters } from "../../data/explorer-state.js";
import { UI } from "../../copy/ui-words.js";
import { fillSelect } from "../../components/select.js";
import { toggleGroup } from "../../components/toggle-group.js";

const SELECTS = { decade: "f-decade", city: "f-city", venue: "f-venue" };
const $ = (id) => document.getElementById(id);

function fillOptions(crossings) {
  const decades = [...new Set(crossings.map((c) => c.decade))].sort((a, b) => a - b);
  fillSelect($(SELECTS.decade), [
    { value: "all", label: UI.controls[0][1] || "All decades" },
    ...decades.map((d) => ({ value: d, label: `${d}s` })),
  ]);

  // Cities by number of shows, with "not recorded" last.
  const cityCounts = d3.rollup(crossings, (v) => v.length, (c) => c.city);
  const cities = [...cityCounts.keys()]
    .filter((c) => c !== "Unknown")
    .sort((a, b) => cityCounts.get(b) - cityCounts.get(a));
  fillSelect($(SELECTS.city), [
    { value: "all", label: UI.controls[1][1] || "All cities" },
    ...cities.map((c) => ({ value: c, label: c })),
    { value: "Unknown", label: UI.controls[1][2] || "City not recorded" },
  ]);

  fillSelect($(SELECTS.venue), [
    { value: "all", label: UI.controls[2][1] || "All origins" },
    ...VENUE_GROUPS.map((v, i) => ({ value: v, label: UI.legend[i] || v })),
  ]);
}

export function initFilters(crossings, onChange) {
  fillOptions(crossings);

  for (const [key, id] of Object.entries(SELECTS)) {
    $(id).addEventListener("change", (e) => {
      state[key] = e.target.value;
      onChange();
    });
  }

  toggleGroup(document.querySelectorAll("[data-basis]"), "basis", (basis) => {
    state.basis = basis;
    onChange();
  });

  $("f-reset").addEventListener("click", () => {
    resetFilters();
    Object.values(SELECTS).forEach((id) => ($(id).value = "all"));
    onChange();
  });
}
