// Motion and scrolling helpers.

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Run `fn` at most once per animation frame while the page scrolls (and,
// with `resize: true`, when the window changes size).
export function onScrollFrame(fn, { resize = false } = {}) {
  let queued = false;
  const run = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      fn();
    });
  };
  window.addEventListener("scroll", run, { passive: true });
  if (resize) window.addEventListener("resize", run);
  return run;
}

// Call `fn(width)` when the element's width changes (height changes are ignored).
export function onWidthChange(el, fn) {
  let last = Math.round(el.clientWidth);
  const ro = new ResizeObserver(() => {
    const w = Math.round(el.clientWidth);
    if (w === last) return;
    last = w;
    fn(w);
  });
  ro.observe(el);
  return ro;
}
