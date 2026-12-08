// Number helpers for animation and layout.

// Keeps v within lo and hi; if they cross, lo wins (e.g. a card taller than
// the screen stays pinned to its top).
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

// How far `p` is through the window from `from` to `to`, as 0 to 1.
export const span = (p, from, to) => clamp((p - from) / (to - from));

// Fast start, gentle stop.
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

export const random = (lo, hi) => lo + Math.random() * (hi - lo);
