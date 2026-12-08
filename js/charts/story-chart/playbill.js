// The first show's playbill in the story chart.
//   setShow(crossing)         which show's playbill
//   move(state, arc, height)  "large" and alone, "arc" resting on the arc,
//                             or null (hidden)
// Also drawPlaybillCard(), the image-or-placeholder card the thumbnails share.

import { playbillFor } from "../../config/images.js";

const PW = 200;
const PH = 300;

// A title in at most four short lines; long words are cut.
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

// Fills `card` (a <g>, top left at 0,0) with the playbill image, or a
// placeholder with the title when there is none.
export function drawPlaybillCard(card, { src, title, w, h, labelClass, lineH, max }) {
  card.selectAll("*").remove();
  if (src) {
    card.append("image").attr("href", src).attr("width", w).attr("height", h).attr("preserveAspectRatio", "xMidYMid slice");
    return;
  }
  card.append("rect").attr("class", "g-playbill-card").attr("width", w).attr("height", h).attr("rx", 3);
  const lines = ["Playbill", ...wrap(title, max)];
  lines.forEach((line, i) => card.append("text").attr("class", labelClass)
    .attr("x", w / 2).attr("y", h / 2 + (i - (lines.length - 1) / 2) * lineH + lineH * 0.3).text(line));
}

export function createPlaybill(svg, geo, { reduced, dur }) {
  const { width, base, m, height } = geo;
  const g = svg.append("g").attr("class", "g-playbill").style("opacity", 0)
    .attr("transform", `translate(${width / 2},${(m.top + base) / 2}) scale(0.6)`);
  let showId = null;

  const card = g.append("g").attr("transform", `translate(${-PW / 2},${-PH / 2})`);

  function setShow(c) {
    if (c.id === showId) return;
    showId = c.id;
    drawPlaybillCard(card, { src: playbillFor(c.id), title: c.title, w: PW, h: PH, labelClass: "g-playbill-label", lineH: 20, max: 16 });
  }

  let current = null;
  const at = (p) => `translate(${p.x},${p.y}) scale(${p.k})`;

  // The first scene. arc: { cx, apex } from drawArc; arcHeight: the playbill's height there.
  function move(state, arc, arcHeight) {
    let p = null;
    if (state === "large") {
      const hp = Math.min((base - m.top) * 0.85, width * 0.55 * (PH / PW));
      p = { x: width / 2, y: height / 2, k: hp / PH };
    } else if (state === "arc" && arc) {
      p = { x: arc.cx, y: arc.apex + 6 - arcHeight / 2, k: arcHeight / PH };
    }
    if (p && state === "large" && current !== "large") {
      // Pops in on its own: from a little smaller, with a slight overshoot.
      g.interrupt()
        .attr("transform", at({ ...p, k: p.k * 0.6 }))
        .style("opacity", 0)
        .transition().duration(reduced ? 0 : 650).ease(d3.easeBackOut.overshoot(1.4))
        .style("opacity", 1).attr("transform", at(p));
    } else if (p) {
      g.transition().duration(reduced ? 0 : 1100).ease(d3.easeCubicInOut)
        .style("opacity", 1).attr("transform", at(p));
    } else {
      g.transition().duration(dur / 2).style("opacity", 0);
    }
    current = p ? state : null;
  }

  return { setShow, move };
}
