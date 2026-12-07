// Three tiles under the explorer chart: the typical (median) wait for shows
// that opened in each period, and how many shows that is.

import { lagOf, valuesByPeriod } from "../data/crossings.js";
import { plural } from "../lib/format.js";

const SMALL_SAMPLE = 20;

function tileText({ period, values }) {
  const n = values.length;
  const median = n ? d3.median(values) : null;
  return {
    label: period.label,
    value: median === null ? "—" : `${median}<span> ${median === 1 ? "year" : "years"}</span>`,
    note: n === 0 ? "no shows match" : `median wait · ${plural(n, "show")}${n < SMALL_SAMPLE ? ", small sample" : ""}`,
  };
}

export function renderPeriodTiles(el, crossings, basis) {
  const opened = crossings.filter((c) => c.status === "opened");
  const tiles = valuesByPeriod(opened, (c) => c.opened.year, (c) => lagOf(c, basis)).map(tileText);
  d3.select(el)
    .selectAll(".period")
    .data(tiles)
    .join((enter) => {
      const tile = enter.append("div").attr("class", "period");
      tile.append("p").attr("class", "period-label");
      tile.append("p").attr("class", "period-value");
      tile.append("p").attr("class", "period-n");
      return tile;
    })
    .call((tile) => {
      tile.select(".period-label").text((d) => d.label);
      tile.select(".period-value").html((d) => d.value);
      tile.select(".period-n").text((d) => d.note);
    });
}
