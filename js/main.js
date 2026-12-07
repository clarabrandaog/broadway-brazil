// Entry point. Loads the words and the data, then starts each part of the
// page in order: cover, story (with its intro), explorer.
// See ARCHITECTURE.md for how the code is organised.

import { loadCopy, applyCopy } from "./copy/apply.js";
import { loadData } from "./data/load.js";
import { renderLegends } from "./components/legend.js";
import { initCover } from "./sections/cover.js";
import { initStory } from "./sections/story/index.js";
import { initExplorer, showLoadError } from "./sections/explorer/index.js";

async function init() {
  // Words first, so labels are right when the charts draw. If copy.md can't
  // be read, the text already in the HTML stays.
  let copy = null;
  try {
    copy = await loadCopy();
    applyCopy(copy);
  } catch {
    copy = null;
  }
  renderLegends();
  initCover();

  let data;
  try {
    data = await loadData();
  } catch {
    showLoadError();
    return;
  }
  initStory(copy, data.crossings);
  initExplorer(data.crossings);
}

init();
