// Playbills on arcs. The labelled musical of a step gets a large playbill in
// the empty space at the top of the chart, above every lit arc, with a thin
// leader line down to its own arc (topThumbs). Any arc under the pointer
// shows a smaller one on top of the arc (or just inside, when the arc is too
// tall); ones that would overlap are moved sideways, with a leader line back
// to their arc. A placeholder with the title until an image is set in
// config/images.js.

import { venueKey } from "../../data/crossings.js";
import { playbillFor } from "../../config/images.js";
import { arcSamples } from "./layouts.js";

const RATIO = 2 / 3; // width to height
const MAX_TRIES = 24;

const NOTE_ROOM = 18; // kept free above a labelled show's playbill

// Split a title into short lines for a small placeholder; long words are cut.
function wrap(text, max) {
  const lines = [];
  for (const raw of text.split(/\s+/)) {
    const word = raw.length > max ? `${raw.slice(0, max - 1)}…` : raw;
    const last = lines[lines.length - 1];
    if (last && (last + " " + word).length <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines.length > 4 ? [...lines.slice(0, 3), "…"] : lines;
}

const TOP = 8 + NOTE_ROOM; // the top playbills' upper edge, under their label
const CLEAR = 12; // kept free between a top playbill and the arcs below it

// How far down the chart a top playbill of height h reaches, with its gap.
export const topBand = (h) => TOP + h + CLEAR;

// The labelled shows' playbills, at the top of the chart: as tall as `maxH`,
// shrunk to clear the lit arcs (`lit`) under them, never below `minH`. A show
// with no such room is left out, for placeThumbs to put on its arc instead.
export function topThumbs(shows, geo, { lit, maxH, minH }) {
  const { width, m } = geo;
  const samples = lit.flatMap(arcSamples);
  const placed = [];
  for (const d of shows) {
    const ax = (d.arc.x0 + d.arc.x1) / 2;
    const ay = d.arc.y0 - 0.75 * d.arc.h;
    // The highest lit arc under a card of width w centred on x.
    const floorAt = (x, w) => d3.min(samples.filter((s) => Math.abs(s.x - x) <= w / 2 + CLEAR), (s) => s.y) ?? ay;
    let h = maxH;
    let x = ax;
    // Shrinking narrows the card, which can uncover a lower floor: settle in a few rounds.
    for (let k = 0; k < 4; k++) {
      const w = h * RATIO;
      x = Math.max(m.left + w / 2, Math.min(width - m.right - w / 2, ax));
      h = Math.min(maxH, Math.min(floorAt(x, w), ay) - CLEAR - TOP);
    }
    if (h < minH) continue;
    const w = h * RATIO;
    const y = TOP + h / 2;
    placed.push({ d, x, y, w, h, ax, ay, box: { x, y: y - NOTE_ROOM / 2, w, h: h + NOTE_ROOM }, moved: true }); // always tied to its arc by a line, however close
  }
  return placed;
}

const overlaps = (a, b, pad) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 + pad && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + pad;

// Where each thumbnail goes: [{ d, x, y, w, h, ax, ay, moved }], centres in px.
// (ax, ay) is the top of the arc it belongs to. Labelled shows (`noted` ids)
// choose first and keep room above for their label.
// `taken`: thumbnails already on the chart, which new ones must not cover.
export function placeThumbs(shows, geo, h, noted = new Set(), taken = []) {
  const { width, m } = geo;
  const w = h * RATIO;
  const minX = m.left + w / 2;
  const maxX = width - m.right - w / 2;
  const minY = 8 + h / 2;
  const placed = [];
  const blocked = () => [...taken, ...placed];
  // Labelled shows first, then the tallest arcs: they have the least room.
  const isNoted = (d) => noted.has(d.key || d.c.id);
  const order = shows.slice().sort((a, b) => isNoted(b) - isNoted(a) || b.arc.h - a.arc.h);
  for (const d of order) {
    const room = isNoted(d) ? NOTE_ROOM : 0;
    const ax = (d.arc.x0 + d.arc.x1) / 2;
    const ay = d.arc.y0 - 0.75 * d.arc.h;
    const above = ay - 6 - h / 2;
    const y0 = above >= minY ? above : ay + 6 + h / 2;
    let spot = null;
    // Try the spot over the arc, then step left and right, then a row higher.
    for (let k = 0; k < MAX_TRIES && !spot; k++) {
      const side = k % 2 ? 1 : -1;
      const step = Math.ceil(k / 2);
      const row = Math.floor(step / 6);
      const t = {
        x: Math.max(minX, Math.min(maxX, ax + side * (step % 6) * (w + 4))),
        y: Math.max(minY, y0 - row * (h + 6)),
        w, h,
      };
      // The box it blocks includes the room for its label.
      const box = { x: t.x, y: t.y - room / 2, w, h: h + room };
      if (t.y - h / 2 - room >= 4 && !blocked().some((p) => overlaps(p.box, box, 3))) spot = { ...t, box };
    }
    spot = spot || { x: Math.max(minX, Math.min(maxX, ax)), y: y0, w, h, box: { x: ax, y: y0, w, h } };
    placed.push({ ...spot, d, ax, ay, moved: Math.abs(spot.x - ax) > 1 || Math.abs(spot.y - y0) > 1 });
  }
  return placed;
}

// Draws (or clears, with an empty list) the thumbnails. They fade in after `delay` ms.
export function drawThumbs(g, thumbs, { delay, dur }) {
  const sel = g.selectAll("g.g-thumb").data(thumbs, (t) => t.d.key || t.d.c.id)
    .join((enter) => {
      const t = enter.append("g").attr("class", (d) => `g-thumb venue-${venueKey(d.d.c)}`).style("opacity", 0);
      t.append("line").attr("class", "g-thumb-leader");
      t.append("g").attr("class", "g-thumb-card");
      return t;
    });
  sel.select("line")
    .attr("x1", (t) => t.x).attr("y1", (t) => (t.y < t.ay ? t.y + t.h / 2 : t.y - t.h / 2))
    .attr("x2", (t) => t.ax).attr("y2", (t) => t.ay)
    .attr("display", (t) => (t.moved ? null : "none"));
  sel.select(".g-thumb-card").each(function (t) {
    const card = d3.select(this).attr("transform", `translate(${t.x - t.w / 2},${t.y - t.h / 2})`);
    card.selectAll("*").remove();
    // A later production's own playbill if one is set, else the show's.
    const src = (t.d.key && playbillFor(t.d.key)) || playbillFor(t.d.c.id);
    if (src) {
      card.append("image").attr("href", src).attr("width", t.w).attr("height", t.h).attr("preserveAspectRatio", "xMidYMid slice");
      return;
    }
    card.append("rect").attr("class", "g-playbill-card").attr("width", t.w).attr("height", t.h).attr("rx", 2);
    const lines = ["Playbill", ...wrap(t.d.c.title, Math.max(5, Math.floor((t.w - 4) / 5.5)))];
    lines.forEach((line, i) => card.append("text").attr("class", "g-thumb-label")
      .attr("x", t.w / 2).attr("y", t.h / 2 + (i - (lines.length - 1) / 2) * 10 + 3).text(line));
  });
  sel.transition().delay(delay).duration(dur / 2).style("opacity", 1);
  return sel;
}
