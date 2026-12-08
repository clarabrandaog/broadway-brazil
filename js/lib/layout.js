// Geometry for placing marks without overlaps and finding the nearest line.

import { clamp } from "./math.js";

// Distance from a point to a line segment.
export function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  let t = len2 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
  t = clamp(t);
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

// Spread items that share one column sideways so they don't sit on each other.
// Sets `it.x` on every item; each already has `y`.
export function dodge(items, center, minGap, step) {
  const placed = [];
  for (const it of items.sort((a, b) => a.y - b.y)) {
    let offset = 0;
    for (let k = 0; k < 12; k++) {
      offset = k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * step;
      const x = center + offset;
      if (!placed.some((p) => Math.abs(p.x - x) < minGap && Math.abs(p.y - it.y) < minGap)) break;
    }
    it.x = center + offset;
    placed.push(it);
  }
}
