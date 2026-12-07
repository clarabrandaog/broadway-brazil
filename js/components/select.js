// Fill a <select> with options: [{ value, label }].

export function fillSelect(select, options) {
  d3.select(select)
    .selectAll("option")
    .data(options)
    .join("option")
    .attr("value", (d) => d.value)
    .text((d) => d.label);
}
