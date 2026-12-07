// Small keys for the marks' shapes (announced, exact date, year only), set
// after the venue rows of the explorer's key (components/venue-key.js).
// Labels come from the Legend list in copy.md (UI.legend); text stays in ink.

import { UI } from "../copy/ui-words.js";
import { escapeHtml } from "../lib/format.js";

const line = (cls) => `<svg width="22" height="10" aria-hidden="true"><line class="key-line ${cls}" x1="1" y1="9" x2="21" y2="1"/></svg>`;

// Swatch and label (index into UI.legend) for each key.
const KEYS = {
  "broadway": { swatch: line("venue-broadway"), label: 0 },
  "off-broadway": { swatch: line("venue-off-broadway"), label: 1 },
  "west": { swatch: line("venue-west"), label: 2 },
  "ghost": {
    swatch: '<svg width="26" height="10" aria-hidden="true"><line class="key-line ghost" x1="1" y1="9" x2="17" y2="3"/><circle class="key-ghost" cx="21" cy="5" r="3.5"/></svg>',
    label: 3,
  },
  // The same, as a ring alone, where announced shows have no line (the lag).
  "ghost-dot": {
    swatch: '<svg width="10" height="10" aria-hidden="true"><circle class="key-ghost" cx="5" cy="5" r="3.5"/></svg>',
    label: 3,
  },
  "exact": { swatch: '<svg width="14" height="10" aria-hidden="true"><circle class="key-exact" cx="7" cy="5" r="3"/></svg>', label: 4 },
  "year": { swatch: '<svg width="18" height="10" aria-hidden="true"><rect class="key-year" x="1" y="2.5" width="16" height="5" rx="2.5"/></svg>', label: 5 },
};

function keyHtml(id) {
  if (id === "|") return '<span class="key-sep" aria-hidden="true"></span>';
  const k = KEYS[id];
  return k ? `<span class="key">${k.swatch}<span>${escapeHtml(UI.legend[k.label])}</span></span>` : "";
}

// The keys named in `ids` ("|" for a divider), as HTML.
export function keysHtml(ids) {
  return ids.map(keyHtml).join("");
}
