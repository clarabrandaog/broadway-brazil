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
  // Steps 6 to 11 and 13: every show as an arc, like the first one. (The "wait"
  // layout, dots at the height of their wait, is kept for later.)
  // As the card scrolls past: all periods, then each one in turn, boxed.
  6: { layout: "arcs", show: opened, medians: true,
       phases: [
         { at: 0 },
         { at: 0.25, focus: "pre", lit: openedBy(1999) },
         { at: 0.5, focus: "mid", lit: openedIn(2000, 2009) },
         { at: 0.75, focus: "now", lit: openedIn(2010, 2026) },
       ] },
  // The author's first Broadway show: Les Misérables' 2017 return to São
  // Paulo, drawn as a second arc (`productions`: later productions, by id).
  7: { layout: "arcs", show: opened, lit: is("les-miserables"), productions: ["les-miserables-2"],
       notes: [{ id: "les-miserables-2", text: "Les Misérables, 2017", dx: 0, dy: -6, anchor: "middle" }] },
  8: { layout: "arcs", show: opened, lit: (c) => openedIn(2010, 2026)(c) && waitOf(c) >= 30,
       notes: [{ id: "kiss-me-kate", text: "Kiss Me, Kate: 67 years", dx: 0, dy: -6, anchor: "middle" }] },
  // Zoomed in on the recent years: only shows that opened since 2010 and
  // whose arc starts inside the window, so the short waits are readable.
  9: { layout: "arcs", years: [2007, 2027],
       show: (c) => openedIn(2010, 2026)(c) && c.originYear >= 2007,
       lit: (c) => openedIn(2010, 2026)(c) && waitOf(c) <= 3,
       notes: [{ id: "elvis-musical-revolution", text: "Elvis: 1 year", dx: 0, dy: -6, anchor: "middle" }] },
  // Wicked's four productions, from its 2003 Broadway opening: three in São
  // Paulo, then Rio. Zoomed in on the arcs that start in the window.
  10: { layout: "arcs", years: [2001, 2027],
        show: (c) => opened(c) && c.originYear >= 2001, lit: is("wicked"),
        productions: ["wicked-2", "wicked-3", "wicked-4"],
        notes: [
          { id: "wicked", text: "Wicked: 4 productions", dx: 0, dy: -6, anchor: "middle" },
          { id: "wicked-4", text: "Rio, 2026", dx: 0, dy: -6, anchor: "middle", playbill: false },
        ] },
  // Yank's single crossing, in the same window as Wicked's four.
  11: { layout: "arcs", years: [2001, 2027],
        show: (c) => opened(c) && c.originYear >= 2001, lit: is("yank"),
        notes: [{ id: "yank", text: "Yank!, 2018", dx: 0, dy: -6, anchor: "middle" }] },
  12: { layout: "cities", show: opened },
  // The close, in three beats as the card scrolls: the shows announced and
  // still waiting (`waiting`: dashed arcs up to today) beside the first
  // crossing, every crossing at once, then only the first crossing and the
  // show the next one is waiting for, The Devil Wears Prada.
  13: { layout: "arcs", show: opened,
        phases: [
          { at: 0, lit: is("my-fair-lady"), waiting: true,
            notes: [
              { id: "my-fair-lady", text: "My Fair Lady, 1962", dx: 0, dy: -6, anchor: "middle", playbill: false },
              { id: "waiting:devil-wears-prada", text: "The Devil Wears Prada", dx: 4, dy: -8, anchor: "end", playbill: false },
            ] },
          { at: 0.35 },
          { at: 0.65, lit: is("my-fair-lady"), waiting: ["devil-wears-prada"],
            notes: [
              { id: "my-fair-lady", text: "My Fair Lady, 1962", dx: 0, dy: -6, anchor: "middle" },
              { id: "waiting:devil-wears-prada", text: "The Devil Wears Prada", dx: 4, dy: -8, anchor: "end" },
            ] },
        ] },
};

// For a step with no scene of its own.
export const FALLBACK = { layout: "pile", show: opened };

// Before the first step: already My Fair Lady's large playbill (step 1's first
// moment), so the screen is never empty between the intro and the story.
export const BEFORE = { layout: "one", show: is("my-fair-lady"), bare: true, playbill: "large" };
