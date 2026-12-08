// The one tooltip on the page (#tooltip). Hover previews it; click or tap
// pins it so its links can be clicked. Escape or the close button unpins it.

import { clamp } from "../lib/math.js";

const el = document.getElementById("tooltip");
let pinned = false;
let onUnpin = null;
let spot = null; // [left, top] of the card now showing, unrounded

const PAD = 14; // from the pointer
const EDGE = 8; // from the window's edges
const GAP = 8; // from anything it must not cover

// Next to the pointer and inside the window, never over the `avoid`
// rectangles (such as playbills). Tries the four corners around the pointer
// first, then spots beside each rectangle. `keep`, an earlier [left, top],
// wins whenever it covers nothing heavier than weight 1 (step text, say),
// so a card that grows stays where it was. `h` is the height to make room
// for, which can be more than the card's own (`own`, which sets how far
// above the pointer the card sits).
function place(x, y, avoid = [], keep = null, h = el.offsetHeight) {
  const w = el.offsetWidth;
  const own = el.offsetHeight;
  const clampX = (l) => clamp(l, EDGE, window.innerWidth - w - EDGE);
  const clampY = (t) => clamp(t, EDGE, window.innerHeight - h - EDGE);
  // How much of the rectangles a tooltip at (l, t) would cover, in px²,
  // each scaled by its weight (default 1).
  const covered = (l, t, list = avoid) => d3.sum(list, (r) => (r.weight ?? 1) *
    Math.max(0, Math.min(l + w, r.right + GAP) - Math.max(l, r.left - GAP)) *
    Math.max(0, Math.min(t + h, r.bottom + GAP) - Math.max(t, r.top - GAP)));
  const heavy = avoid.filter((r) => (r.weight ?? 1) > 1);
  const held = keep && [clampX(keep[0]), clampY(keep[1])];
  const spots = [
    [x + PAD, y + PAD], [x - w - PAD, y + PAD], [x + PAD, y - own - PAD], [x - w - PAD, y - own - PAD],
    ...avoid.flatMap((r) => [
      [r.right + GAP, y - h / 2], [r.left - w - GAP, y - h / 2],
      [x - w / 2, r.bottom + GAP], [x - w / 2, r.top - h - GAP],
    ]),
  ].map(([l, t]) => [clampX(l), clampY(t)]);
  // The first spot that covers nothing; on a small screen with no such spot,
  // the one that covers least (heavy rectangles count for more).
  const [left, top] = (held && covered(...held, heavy) === 0 && held) ||
    spots.find(([l, t]) => covered(l, t) === 0) || d3.least(spots, ([l, t]) => covered(l, t));
  spot = [left, top];
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
}

// `fullHtml`, the card a click would pin, is measured first: the preview
// is placed where that card fits too, so pinning adds lines under it and
// moves nothing.
export function showTooltip(html, x, y, avoid, fullHtml = null, keep = null) {
  if (pinned) return;
  el.hidden = false;
  let h = 0;
  if (fullHtml) {
    el.classList.add("is-pinned");
    el.innerHTML = fullHtml;
    h = el.offsetHeight;
  }
  el.classList.remove("is-pinned");
  el.innerHTML = html;
  place(x, y, avoid, keep, Math.max(h, el.offsetHeight));
}

// `unpinCallback` runs when the pinned tooltip is closed by any means.
export function pinTooltip(html, x, y, avoid, unpinCallback) {
  // Opening the full card from the hover preview: it grows down from where
  // the preview was, so the lines the two share do not move.
  const keep = !pinned && !el.hidden ? spot : null;
  pinned = false;
  showTooltip(html, x, y, avoid, null, keep);
  pinned = true;
  onUnpin = unpinCallback;
  el.classList.add("is-pinned");
  el.querySelector(".tt-close")?.addEventListener("click", () => hideTooltip(), { once: true });
}

// `force: false` leaves a pinned tooltip open.
export function hideTooltip(force = true) {
  if (pinned && !force) return;
  pinned = false;
  el.hidden = true;
  if (onUnpin) {
    const cb = onUnpin;
    onUnpin = null;
    cb();
  }
}

export function isPinned() {
  return pinned;
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") hideTooltip();
});
