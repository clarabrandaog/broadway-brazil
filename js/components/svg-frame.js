// An empty, sized <svg> inside a container, reused across redraws.

export function svgFrame(container, { width, height, label }) {
  const svg = d3.select(container)
    .selectAll("svg")
    .data([null])
    .join("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("width", width)
    .attr("height", height)
    .attr("role", "img")
    .attr("aria-label", label);
  svg.selectAll("*").remove();
  return svg;
}
