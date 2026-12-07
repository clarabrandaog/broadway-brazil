// Loads copy.md and puts its words on the page.
//   [data-copy="Heading > Path"]  filled with that section; hidden if the section is gone.
//   [data-ui="controls.3.1"]      filled with an interface word from UI.

import { parseCopy } from "./parse.js";
import { UI } from "./ui-words.js";

const LINE_TAGS = "h1,h2,h3,p,span,button,summary,a,label,figcaption";

export async function loadCopy(url = "copy.md") {
  const res = await fetch(url, { cache: "no-cache" });
  if (!res.ok) throw new Error(`copy.md: ${res.status}`);
  return parseCopy(await res.text());
}

// "Label: option / option" -> ["Label", "option", "option"]
function splitControl(item) {
  const idx = item.indexOf(":");
  const label = idx < 0 ? item : item.slice(0, idx);
  const rest = idx < 0 ? "" : item.slice(idx + 1);
  return [label.trim(), ...rest.split("/").map((s) => s.trim()).filter(Boolean)];
}

function updateUiWords(copy) {
  const controls = copy.list("Explore it yourself > Controls");
  if (controls) controls.forEach((item, i) => { if (UI.controls[i]) UI.controls[i] = splitControl(item); });
  const legend = copy.list("Explore it yourself > Legend");
  if (legend) legend.forEach((v, i) => { if (i < UI.legend.length) UI.legend[i] = v; });
  const tooltip = copy.list("Explore it yourself > Tooltip labels");
  if (tooltip) tooltip.forEach((v, i) => { if (i < UI.tooltip.length) UI.tooltip[i] = v; });
}

export function applyCopy(copy) {
  document.querySelectorAll("[data-copy]").forEach((el) => {
    const key = el.dataset.copy;
    const mode = el.dataset.copyMode || (el.matches(LINE_TAGS) ? "line" : "html");
    const value = mode === "line" ? copy.line(key) : copy.html(key);
    // A section removed from copy.md is removed from the page too.
    if (value) el.innerHTML = value;
    else el.hidden = true;
  });

  const title = copy.plain("Page title");
  if (title) document.title = title;

  updateUiWords(copy);
  document.querySelectorAll("[data-ui]").forEach((el) => {
    const [group, i, j] = el.dataset.ui.split(".");
    const v = group === "controls" ? UI.controls[+i]?.[+(j || 0)] : UI[group]?.[+i];
    if (v) el.textContent = v;
  });
}
