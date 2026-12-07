// The first show's playbill in the story chart. A labelled placeholder
// until an image is set in config/images.js.
//   setShow(crossing)         which show's playbill
//   move(state, arc, height)  "large" and alone, "arc" resting on the arc,
//                             or null (hidden)
// (Playbills on the other arcs are thumbnails: see thumbs.js.)

import { playbillFor } from "../../config/images.js";

const PW = 200;
const PH = 300;

// Split a title into short lines for the placeholder.
function wrap(text, max = 16) {
  const lines = [];
  for (const word of text.split(/\s+/)) {
    const last = lines[lines.length - 1];
    if (last && (last + " " + word).length <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines.slice(0, 4);
}

export function createPlaybill(svg, geo, { reduced, dur }) {
  const { width, base, m, height } = geo;
  const g = svg.append("g").attr("class", "g-playbill").style("opacity", 0)
    .attr("transform", `translate(${width / 2},${(m.top + base) / 2}) scale(0.6)`);
  let showId = null;

  // What the playbill shows: the image for a show, or a placeholder with its title.
  function setShow(c) {
    if (c.id === showId) return;
    showId = c.id;
    g.selectAll("*").remove();
    const src = playbillFor(c.id);
    if (src) {
      g.append("image").attr("href", src).attr("x", -PW / 2).attr("y", -PH / 2)
        .attr("width", PW).attr("height", PH).attr("preserveAspectRatio", "xMidYMid slice");
      return;
    }
    g.append("rect").attr("class", "g-playbill-card").attr("x", -PW / 2).attr("y", -PH / 2)
      .attr("width", PW).attr("height", PH).attr("rx", 4);
    const lines = ["Playbill", ...wrap(c.title)];
    const top = -6 - ((lines.length - 2) * 20) / 2;
    lines.forEach((line, i) => g.append("text").attr("class", "g-playbill-label").attr("y", top + i * 20).text(line));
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
