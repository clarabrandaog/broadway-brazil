// The scrollytelling part: text cards from copy.md scroll past a sticky
// chart. The card in the middle of the screen picks the scene (scenes.js);
// the chart animates to it.

import { renderStoryChart } from "../../charts/story-chart/index.js";
import { renderStepCards } from "../../components/step-cards.js";
import { onScrollFrame, onWidthChange } from "../../lib/motion.js";
import { initIntro } from "../intro.js";
import { SCENES, FALLBACK, BEFORE } from "./scenes.js";
import { renderVenueKey } from "../../components/venue-key.js";

// The chart's height: on phones the cards scroll over the chart, so it can
// use most of the screen.
function chartHeight(width) {
  return width < 600
    ? Math.max(360, Math.round(window.innerHeight * 0.7))
    : Math.max(320, Math.min(window.innerHeight - 110, width * 1.2)); // room under it for the key
}

// Which phase of a step's scene is showing: progress runs from 0 when the
// card's top reaches the middle of the screen to 1 when its bottom does.
function phaseOf(scene, stepEl) {
  if (!scene?.phases) return null;
  const r = stepEl.getBoundingClientRect();
  const progress = (window.innerHeight / 2 - r.top) / r.height;
  let k = 0;
  scene.phases.forEach((ph, i) => { if (progress >= ph.at) k = i; });
  return k;
}

export function initStory(copy, crossings) {
  const stepsEl = document.getElementById("story-steps");
  const chartEl = document.getElementById("story-chart");
  const graphic = chartEl.parentElement;
  // Steps with no text yet (only a heading) are left out until written.
  const steps = copy ? copy.steps().filter((s) => s.html) : [];
  if (!steps.length) {
    document.getElementById("story").hidden = true;
    return;
  }

  // The paragraphs under the story's own heading, before Step 1, are the intro.
  const introHtml = copy.html(steps[0].parent);
  if (introHtml) initIntro(document.getElementById("story-intro"), introHtml, copy.plain("Scroll hint") || "Scroll to read");

  const stepEls = renderStepCards(stepsEl, steps, (n) => !!SCENES[n]?.phases);
  const stepEl = (n) => stepEls.find((el) => +el.dataset.step === n);
  stepEls.forEach((el) => el.classList.toggle("card-on-top", !!SCENES[+el.dataset.step]?.cardOnTop));

  // A card held at the top of the screen, where it lies over the chart (phones),
  // covers the chart's top: how many of its px the chart should leave empty.
  const coveredTop = (n) => {
    const card = stepEl(n).querySelector(".step-card");
    const svg = chartEl.querySelector("svg");
    if (!SCENES[n]?.cardOnTop || !svg) return 0;
    const c = card.getBoundingClientRect();
    const r = svg.getBoundingClientRect();
    if (c.right <= r.left || c.left >= r.right) return 0; // beside the chart
    const bottom = parseFloat(getComputedStyle(card).top) + card.offsetHeight + 8;
    return Math.max(0, (bottom - r.top) * (svg.viewBox.baseVal.height / r.height));
  };

  const legend = renderVenueKey(graphic.querySelector(".story-legend"), { onFocus: (key) => chart?.focusVenue(key) });

  let chart = null;
  let activeStep = null;
  let activePhase = null;
  const ensureChart = () => {
    if (!chart) chart = renderStoryChart(chartEl, crossings, { height: chartHeight(chartEl.clientWidth) });
    return chart;
  };

  const setActiveCard = (el) => stepEls.forEach((s) => s.classList.toggle("is-active", s === el));

  const showBefore = () => {
    activeStep = null;
    activePhase = null;
    setActiveCard(null);
    ensureChart().scene(BEFORE);
    graphic.classList.remove("is-faded");
    graphic.classList.add("no-legend");
  };

  const show = (n) => {
    if (n === null) return showBefore();
    const base = SCENES[n] || FALLBACK;
    activePhase = phaseOf(base, stepEl(n));
    const scene = activePhase === null ? base : { ...base, ...base.phases[activePhase] };
    ensureChart().scene({ ...scene, top: coveredTop(n) });
    legend.update(chart.venueCounts());
    graphic.classList.toggle("is-faded", !!scene.fade);
    // The colour legend waits until the pile starts: one show needs no key.
    graphic.classList.toggle("no-legend", scene.layout === "one");
  };

  // Within a step that has phases, scrolling moves between them.
  onScrollFrame(() => {
    if (!SCENES[activeStep]?.phases) return;
    if (phaseOf(SCENES[activeStep], stepEl(activeStep)) !== activePhase) show(activeStep);
  });

  // The card crossing the middle band of the screen becomes the active step.
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) {
          // Scrolling back above the first step empties the chart again.
          const isFirst = e.target === stepEls[0];
          if (isFirst && e.boundingClientRect.top > window.innerHeight / 2 && activeStep !== null) showBefore();
          continue;
        }
        const n = +e.target.dataset.step;
        if (n === activeStep) continue;
        activeStep = n;
        setActiveCard(e.target);
        show(n);
      }
    },
    { rootMargin: "-45% 0px -45% 0px" }
  );
  stepEls.forEach((el) => io.observe(el));

  showBefore();

  // Redraw on width changes, keeping the current scene.
  onWidthChange(chartEl, () => {
    chart = null;
    show(activeStep);
  });
}
