// The value axis of a scatter plot: horizontal gridlines, tick labels at the
// left, and the axis title above them.

export function drawValueAxis(g, { y, ticks, x1, x2, labelX, title, titleY, zeroLine = false }) {
  g.selectAll("*").remove();
  g.selectAll("line").data(zeroLine ? ticks : ticks.filter((t) => t > 0)).join("line")
    .attr("class", (t) => (t === 0 ? "baseline" : "gridline"))
    .attr("x1", x1).attr("x2", x2)
    .attr("y1", (t) => y(t)).attr("y2", (t) => y(t));
  g.selectAll("text.tick-label").data(ticks).join("text")
    .attr("class", "tick-label y")
    .attr("x", labelX).attr("y", (t) => y(t) + 4)
    .text((t) => t);
  g.append("text").attr("class", "axis-title").attr("x", labelX).attr("y", titleY).text(title);
}
