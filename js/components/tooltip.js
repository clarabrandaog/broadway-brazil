// The one tooltip on the page (#tooltip). Hover previews it; click or tap
// pins it so its links can be clicked. Escape or the close button unpins it.

const el = document.getElementById("tooltip");
let pinned = false;
let onUnpin = null;

// Next to the pointer, kept inside the window.
function place(x, y) {
  const pad = 14;
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  let left = x + pad;
  let top = y + pad;
  if (left + w > window.innerWidth - 8) left = x - w - pad;
  if (left < 8) left = 8;
  if (top + h > window.innerHeight - 8) top = Math.max(8, y - h - pad);
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
}

export function showTooltip(html, x, y) {
  if (pinned) return;
  el.innerHTML = html;
  el.hidden = false;
  el.classList.remove("is-pinned");
  place(x, y);
}

// `unpinCallback` runs when the pinned tooltip is closed by any means.
export function pinTooltip(html, x, y, unpinCallback) {
  pinned = false;
  showTooltip(html, x, y);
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
