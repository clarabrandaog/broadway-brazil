// The explorer: three views of the same shows, with filters, a count, the
// typical wait per period, and the data as a table. The view is kept in the
// URL hash (#shores, #lag, #producers).

import { state, matches } from "../../data/explorer-state.js";
import { renderShores } from "../../charts/shores.js";
import { renderLag } from "../../charts/lag.js";
import { renderProducers } from "../../charts/producers.js";
import { hideTooltip } from "../../components/tooltip.js";
import { toggleGroup } from "../../components/toggle-group.js";
import { renderPeriodTiles } from "../../components/period-tiles.js";
import { renderDataTable } from "../../components/data-table.js";
import { onWidthChange } from "../../lib/motion.js";
import { initFilters } from "./filters.js";

const VIEWS = {
  shores: renderShores,
  lag: renderLag,
  producers: renderProducers,
};

const el = {
  chart: () => document.getElementById("chart"),
  count: () => document.getElementById("count"),
  periods: () => document.getElementById("periods"),
  table: () => document.getElementById("table-body"),
};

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

  const render = () => {
    hideTooltip();
    const visible = crossings.filter(matches);
    el.count().textContent = countText(visible, crossings.length);
    VIEWS[current](el.chart(), crossings, { basis: state.basis, group: state.group }).focus(matches);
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

  toggleGroup(document.querySelectorAll("[data-group]"), "group", (group) => {
    state.group = group;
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
