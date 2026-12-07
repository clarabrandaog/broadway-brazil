// A playbill inside the story chart: large and alone, or small and resting
// on the arc. A labelled placeholder until an image is set in config/images.js.

const PW = 200;
const PH = 300;

// Returns { move(state, geo, arc) } where state is "large", "arc" or null (hidden).
export function createPlaybill(svg, geo, { src, label }, { reduced, dur }) {
  const { width, base, m, height } = geo;
  const g = svg.append("g").attr("class", "g-playbill").style("opacity", 0)
    .attr("transform", `translate(${width / 2},${(m.top + base) / 2}) scale(0.6)`);
  if (src) {
    g.append("image").attr("href", src).attr("x", -PW / 2).attr("y", -PH / 2)
      .attr("width", PW).attr("height", PH).attr("preserveAspectRatio", "xMidYMid slice");
  } else {
    g.append("rect").attr("class", "g-playbill-card").attr("x", -PW / 2).attr("y", -PH / 2)
      .attr("width", PW).attr("height", PH).attr("rx", 4);
    label.forEach((line, i) => g.append("text").attr("class", "g-playbill-label").attr("y", -6 + i * 20).text(line));
  }

  let current = null;
  const at = (p) => `translate(${p.x},${p.y}) scale(${p.k})`;

  // arc: { cx, apex } from drawArc; arcHeight: the playbill's height there.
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
  return { move };
}
