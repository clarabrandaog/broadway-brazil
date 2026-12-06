import { loadData, lagOf, formatDate, PERIODS, periodOf } from "./data.js";
import { state, matches, initFilters } from "./filters.js";
import { hideTooltip } from "./tooltip.js";
import { renderShores } from "./views/shores.js";
import { renderLag } from "./views/lag.js";
import { renderProducers, groupState } from "./views/producers.js";

const VIEWS = {
  shores: renderShores,
  lag: renderLag,
  producers: renderProducers,
};

let data = null;
let current = VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : "shores";

function setView(view) {
  if (!VIEWS[view]) return;
  current = view;
  document.querySelectorAll(".view-tab").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
  document.querySelectorAll(".view-intro").forEach((el) => (el.hidden = el.id !== `intro-${view}`));
  document.body.dataset.view = view;
}

function renderPeriods(visible) {
  const opened = visible.filter((c) => c.status === "opened");
  const rows = PERIODS.map((p) => {
    const lags = opened.filter((c) => periodOf(c.opened.year) === p).map((c) => lagOf(c, state.basis));
    return { p, n: lags.length, median: lags.length ? d3.median(lags) : null };
  });
  d3.select("#periods")
    .selectAll(".period")
    .data(rows)
    .join((enter) => {
      const el = enter.append("div").attr("class", "period");
      el.append("p").attr("class", "period-label");
      el.append("p").attr("class", "period-value");
      el.append("p").attr("class", "period-n");
      return el;
    })
    .call((el) => {
      el.select(".period-label").text((d) => d.p.label);
      el.select(".period-value").html((d) =>
        d.median === null ? "—" : `${d.median}<span> ${d.median === 1 ? "year" : "years"}</span>`
      );
      el.select(".period-n").text((d) =>
        d.n === 0 ? "no shows match" : `median wait · ${d.n} ${d.n === 1 ? "show" : "shows"}${d.n < 20 ? ", small sample" : ""}`
      );
    });
}

function renderTable(visible) {
  const rows = visible.slice().sort((a, b) => a.landing.t - b.landing.t);
  d3.select("#table-body")
    .selectAll("tr")
    .data(rows, (c) => c.id)
    .join("tr")
    .html((c) => {
      const lag = lagOf(c, state.basis);
      const cells = [
        c.title,
        c.titlePt,
        `${c.venue}, ${state.basis === "first_staged" ? c.firstStagedYear : c.originYear}`,
        c.status === "opened" ? formatDate(c.opened) : `Announced ${formatDate(c.announced)}, not opened`,
        c.city === "Unknown" ? "—" : c.city,
        c.producer || "—",
        lag === null ? "—" : lag,
      ];
      return cells.map((v) => `<td>${String(v).replace(/</g, "&lt;")}</td>`).join("");
    });
}

function render() {
  if (!data) return;
  hideTooltip();
  const visible = data.crossings.filter(matches);
  const opened = visible.filter((c) => c.status === "opened").length;
  document.getElementById("count").textContent =
    `${visible.length} of ${data.crossings.length} shows · ${opened} opened in Brazil, ${visible.length - opened} announced but never opened`;
  VIEWS[current](document.getElementById("chart"), data.crossings);
  renderPeriods(visible);
  renderTable(visible);
}

async function init() {
  try {
    data = await loadData();
  } catch (err) {
    document.getElementById("chart").innerHTML =
      '<p class="error">The data could not be loaded. If you opened this file directly, serve the folder instead (for example with <code>python3 -m http.server</code>).</p>';
    return;
  }
  initFilters(data.crossings, render);
  setView(current);
  document.querySelectorAll(".view-tab").forEach((btn) =>
    btn.addEventListener("click", () => {
      if (btn.disabled || btn.dataset.view === current) return;
      history.replaceState(null, "", `#${btn.dataset.view}`);
      setView(btn.dataset.view);
      render();
    })
  );
  document.querySelectorAll("[data-group]").forEach((btn) =>
    btn.addEventListener("click", () => {
      groupState.by = btn.dataset.group;
      document.querySelectorAll("[data-group]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      render();
    })
  );
  render();

  let lastWidth = 0;
  const ro = new ResizeObserver((entries) => {
    const w = Math.round(entries[0].contentRect.width);
    if (w !== lastWidth) {
      lastWidth = w;
      render();
    }
  });
  ro.observe(document.getElementById("chart"));
}

init();
