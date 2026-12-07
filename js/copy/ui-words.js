// Interface words used inside charts, filters, legends and tooltips.
// These defaults apply until copy.md has loaded, or if it fails to load;
// applyCopy() replaces them with the lists under "Explore it yourself" in copy.md.

export const UI = {
  // One entry per control: [label, option, option, ...]
  controls: [
    ["Opened in", "All decades"],
    ["City", "All cities", "City not recorded"],
    ["Origin", "All origins"],
    ["Wait from", "Original run", "First staging"],
    ["Group by", "Producer", "City"],
    ["Reset"],
    ["Show the data as a table"],
  ],
  legend: ["Broadway", "Off-Broadway", "West End & elsewhere", "Announced, never opened", "Month or day known", "Only the year known"],
  tooltip: [
    "Opened", "City", "Theatre", "Producer", "not recorded",
    "years from origin to Brazil",
    "Announced …, never opened. Waiting … years so far",
    "Later Brazilian productions",
    "Click to pin and open sources",
    "Sources",
  ],
};
