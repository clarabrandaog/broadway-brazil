// Geometry used to place marks without overlaps and to find the nearest line.

// Distance from a point to a line segment.
export function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  let t = len2 ? ((px - x1) * dx + (py - y1) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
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

// Stack colliding items up and down from a centre line (a beeswarm row).
// Sets `it.off` on every item; each already has `x`. Returns the largest offset.
export function swarm(items, r) {
  const placed = [];
  for (const it of items.sort((a, b) => a.x - b.x)) {
    let off = 0;
    for (let k = 0; k < 40; k++) {
      off = k === 0 ? 0 : (k % 2 ? -1 : 1) * Math.ceil(k / 2) * (r * 2 + 1);
      if (!placed.some((p) => Math.abs(p.x - it.x) < r * 2 + 1 && p.off === off)) break;
    }
    it.off = off;
    placed.push(it);
  }
  return d3.max(placed, (p) => Math.abs(p.off)) || 0;
}
