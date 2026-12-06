// Hover and pin behaviour shared by every view. A transparent rect catches the
// pointer; `find` returns the mark nearest to it (or null), `highlight` styles it.

import { crossingHtml, showTooltip, pinTooltip, hideTooltip, isPinned } from "./tooltip.js";

export function attachHover(svg, box, find, highlight) {
  let active = null;
  let pinnedItem = null;

  const set = (item) => {
    if (item !== active) {
      active = item;
      highlight(item);
    }
  };

  svg.append("rect")
    .attr("class", "hit")
    .attr("x", box.x).attr("y", box.y).attr("width", box.width).attr("height", box.height)
    .on("pointermove", (event) => {
      if (event.pointerType === "touch" || isPinned()) return;
      const item = find(d3.pointer(event, svg.node()), event.pointerType);
      set(item);
      if (item) showTooltip(crossingHtml(item.c), event.clientX, event.clientY);
      else hideTooltip(false);
    })
    .on("pointerleave", () => {
      if (isPinned()) return;
      set(null);
      hideTooltip(false);
    })
    .on("click", (event) => {
      const item = find(d3.pointer(event, svg.node()), event.pointerType);
      if (!item || item === pinnedItem) {
        pinnedItem = null;
        hideTooltip();
        set(null);
        return;
      }
      pinnedItem = item;
      set(item);
      pinTooltip(crossingHtml(item.c), event.clientX, event.clientY, () => {
        pinnedItem = null;
        set(null);
      });
    });
}
