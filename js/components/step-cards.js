// The story's text cards, one per step in copy.md.
// A step whose chart changes partway (it has phases) gets a taller card.

export function renderStepCards(el, steps, hasPhases) {
  el.innerHTML = steps
    .map((s) => `<article class="step${hasPhases(s.n) ? " has-phases" : ""}" data-step="${s.n}"><div class="step-card">${s.html}</div></article>`)
    .join("");
  // Phones hold a phased card at the foot of the screen, which needs its height.
  const ro = new ResizeObserver((entries) => {
    for (const e of entries) e.target.style.setProperty("--card-h", `${e.target.offsetHeight}px`);
  });
  el.querySelectorAll(".has-phases .step-card").forEach((card) => ro.observe(card));
  return [...el.querySelectorAll(".step")];
}
