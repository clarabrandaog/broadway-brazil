// What the story chart shows at each step, keyed by the step number in
// copy.md ("### Step 3: ..."). The same marks carry through every step:
//   show = which shows are on the chart, lit = which of those are bright.
// See charts/story-chart/index.js for every field a scene can set.
//
// A scene with `phases` changes as its card scrolls past: each phase starts
// at a point `at` (0 = the card's top reaches mid-screen, 1 = its bottom does)
// and overrides fields of the scene.

import { opened, openedBy, openedIn, waitOf, is } from "../../data/predicates.js";

export const SCENES = {
  // The first show: its playbill large on its own, then zooming out onto the
  // arc between New York 1956 and Rio 1962.
  1: { layout: "one", show: is("my-fair-lady"),
       phases: [{ at: 0, bare: true, playbill: "large" }, { at: 0.5, playbill: "arc" }] },
  2: { layout: "pile", show: openedBy(1999), outline: ["my-fair-lady"],
       notes: [{ id: "my-fair-lady", text: "My Fair Lady", dx: 0, dy: -14, anchor: "start" }] },
  3: { layout: "pile", show: (c) => openedBy(1999)(c) || c.id === "les-miserables", lit: is("les-miserables"),
       outline: ["les-miserables"], notes: [{ id: "les-miserables", text: "Les Misérables, 2001", dx: 0, dy: -14, anchor: "middle" }] },
  4: { layout: "pile", show: openedBy(2009), lit: openedIn(2000, 2009), outline: ["les-miserables"] },
  5: { layout: "pile", show: openedBy(2026), lit: openedIn(2010, 2026) },
  6: { layout: "wait", show: opened, medians: true },
  7: { layout: "wait", show: opened, lit: (c) => openedIn(2010, 2026)(c) && waitOf(c) >= 30,
       notes: [{ id: "kiss-me-kate", text: "Kiss Me, Kate: 67 years", dx: -10, dy: 4, anchor: "end" }] },
  8: { layout: "wait", show: opened, lit: (c) => openedIn(2010, 2026)(c) && waitOf(c) <= 3,
       notes: [{ id: "elvis-musical-revolution", text: "Elvis: 1 year", dx: -8, dy: -10, anchor: "end" }] },
  9: { layout: "cities", show: opened },
  10: { layout: "pile", show: opened, fade: true },
};

// For a step with no scene of its own.
export const FALLBACK = { layout: "pile", show: opened };

// Before the first step: the chart is empty, so the first scene can pop in.
export const BEFORE = { layout: "one", show: is("my-fair-lady"), bare: true };
