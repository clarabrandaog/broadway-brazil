// The story's text cards, one per step in copy.md.
// A step whose chart changes partway (it has phases) gets a taller card.

export function renderStepCards(el, steps, hasPhases) {
  el.innerHTML = steps
    .map((s) => `<article class="step${hasPhases(s.n) ? " has-phases" : ""}" data-step="${s.n}"><div class="step-card">${s.html}</div></article>`)
    .join("");
  return [...el.querySelectorAll(".step")];
}
