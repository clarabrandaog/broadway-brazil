// The explorer: two views of the same shows, with filters, a colour key, a
// count, the typical wait per period, and the data as a table. The view is
// kept in the URL hash (#shores, #lag).

import { state, matches } from "../../data/explorer-state.js";
import { renderShores } from "../../charts/shores.js";
import { renderLag } from "../../charts/lag.js";
import { hideTooltip } from "../../components/tooltip.js";
import { toggleGroup } from "../../components/toggle-group.js";
import { renderPeriodTiles } from "../../components/period-tiles.js";
import { renderDataTable } from "../../components/data-table.js";
import { renderVenueKey } from "../../components/venue-key.js";
import { keysHtml } from "../../components/legend.js";
import { venueKey } from "../../data/crossings.js";
import { onWidthChange } from "../../lib/motion.js";
import { initFilters } from "./filters.js";

const VIEWS = {
  shores: renderShores,
  lag: renderLag,
};

const el = {
  chart: () => document.getElementById("chart"),
  count: () => document.getElementById("count"),
  periods: () => document.getElementById("periods"),
  table: () => document.getElementById("table-body"),
  legend: () => document.getElementById("explore-legend"),
};

// Points the chart at one venue: CSS fades the others (explorer.css).
const focusVenue = (key) => el.chart().querySelector("svg")?.setAttribute("data-venue-focus", key || "");

export function viewFromHash() {
  const v = location.hash.slice(1);
  return VIEWS[v] ? v : "shores";
}

function countText(visible, total) {
  const opened = visible.filter((c) => c.status === "opened").length;
  return `${visible.length} of ${total} shows · ${opened} opened in Brazil, ${visible.length - opened} announced but never opened`;
}

export function initExplorer(crossings) {
  let current = viewFromHash();
  const legend = renderVenueKey(el.legend(), {
    swatch: "line",
    onFocus: focusVenue,
    // Announced shows are dashed lines in The shows, rings alone in The lag.
    after: '<span class="key-sep" aria-hidden="true"></span>'
      + `<span class="only-shores">${keysHtml(["ghost"])}</span><span class="only-lag">${keysHtml(["ghost-dot"])}</span>`
      + keysHtml(["exact", "year"]),
  });

  const render = () => {
    hideTooltip();
    const visible = crossings.filter(matches);
    el.count().textContent = countText(visible, crossings.length);
    VIEWS[current](el.chart(), crossings, { basis: state.basis }).focus(matches);
    legend.update(Object.fromEntries(d3.rollup(visible, (v) => v.length, venueKey)));
    focusVenue(legend.focused());
    renderPeriodTiles(el.periods(), visible, state.basis);
    renderDataTable(el.table(), visible, state.basis);
  };

  // Tabs show one view and its explanation.
  const setView = (view) => {
    current = view;
    tabs.set(view);
    document.querySelectorAll(".view-intro").forEach((intro) => (intro.hidden = intro.id !== `intro-${view}`));
    document.body.dataset.view = view;
  };
  const tabs = toggleGroup(document.querySelectorAll(".view-tab"), "view", (view) => {
    history.replaceState(null, "", `#${view}`);
    setView(view);
    render();
  });

  initFilters(crossings, render);
  setView(current);
  render();
  onWidthChange(el.chart(), render);
}

// Shown in place of the chart when the data can't be loaded.
export function showLoadError() {
  el.chart().innerHTML =
    '<p class="error">The data could not be loaded. If you opened this file directly, serve the folder instead (for example with <code>python3 -m http.server</code>).</p>';
}
