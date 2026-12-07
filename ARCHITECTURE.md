# How the code is organised

Plain D3 v7 (`lib/d3.v7.min.js`, the global `d3`) and ES modules. There is no build step: serve the folder (`python3 -m http.server`) and open it.

The words live in `copy.md`, the data in `data/*.json`, and the pictures in `images/`, set up in `js/config/images.js`. The code reads all three. It never changes them.

## Folders, from the bottom up

| Folder | What goes there | Depends on |
|---|---|---|
| `js/lib/` | Small helpers that know nothing about this project: text, numbers, motion and scrolling, geometry. | nothing |
| `js/data/` | Loading and deriving the data (`load.js`, `dates.js`, `crossings.js`), tests used by the story scenes (`predicates.js`), and what the reader has chosen in the explorer (`explorer-state.js`). No DOM. | `lib` |
| `js/copy/` | Reading `copy.md` and putting its words on the page. `ui-words.js` holds the interface words (controls, legend, tooltip). | `lib` |
| `js/config/` | Settings a person edits by hand: the pictures. | nothing |
| `js/components/` | The component library: reusable UI pieces, each with one job. They take data and options and draw; they hold no page state. | `lib`, `data`, `copy` |
| `js/charts/` | One module per chart, built from components. Each returns a small API (`focus(predicate)` or `scene(spec)`). | everything above |
| `js/sections/` | One module per part of the page (cover, intro, story, explorer). Each wires charts and components to the DOM, scrolling and controls. | everything above |
| `js/main.js` | The entry point: loads the words and the data, then starts each section. | sections |

## Components

| Component | What it draws |
|---|---|
| `svg-frame.js` | An empty, sized `<svg>`, reused across redraws |
| `show-mark.js` | One show's mark: a dot, a year capsule or a ghost ring, depending on how precisely its date is known |
| `value-axis.js` | Gridlines, tick labels and the title of a value axis |
| `year-axis.js` | Year labels and the rules at 2000 and 2010 |
| `median-bands.js` | The typical wait per period: the median line, the middle-half band and the label |
| `hover.js` | Hover and pin for any chart, a nearest-point finder and a focus highlighter |
| `tooltip.js` | The page's one tooltip: show, pin, hide |
| `crossing-card.js` | The tooltip's content for one show |
| `legend.js` | Keys for the marks' shapes (announced, exact date, year only) |
| `venue-key.js` | The colour key: one row per venue with its count; pointing picks out its shows |
| `toggle-group.js` | Buttons where one is pressed (the view tabs) |
| `select.js` | Fills a `<select>` |
| `period-tiles.js` | The three "typical wait" tiles under the explorer chart |
| `data-table.js` | The data as a table |
| `picture-card.js` | A framed picture or a labelled placeholder (cover and intro) |
| `step-cards.js` | The story's text cards |

## Charts

- `charts/shores.js` ("The shows") and `charts/lag.js` are the two explorer views. Each is `render(container, crossings, { basis })` and returns `{ focus(predicate) }`.
- `charts/story-chart/` is the chart behind the story:
  - `index.js` animates between scenes.
  - `geometry.js` holds the sizes and scales.
  - `layouts.js` places the marks for the pile, arcs, wait and cities layouts. The wait layout (dots at the height of their wait) is not used by any step at the moment; it is kept for later.
  - `layers.js` draws the axis, count, city labels, notes and the arcs.
  - `first-show.js` draws the arc in step 1.
  - `playbill.js` draws the large playbill: My Fair Lady's, and the one that appears when you hover over an arc.
  - `thumbs.js` draws playbills on the arcs: the labelled show's of a step (Kiss Me, Kate; Elvis) large, in a band kept free at the top of the chart, with a line down to its arc; the one under the pointer smaller, on its arc.

## Where to change things

- **Text:** edit `copy.md`.
- **What the chart shows at each story step:** edit `js/sections/story/scenes.js`.
- **The colour key** (under the chart, with counts; pointing at a venue picks out its shows, a click holds it): `js/components/venue-key.js`, used by the story and the explorer. The explorer adds the mark-shape keys from `legend.js`.
- **Timing of the intro:** edit the `T` table at the top of `js/sections/intro.js`.
- **Pictures:** add the file to `images/` and set its `src` in `js/config/images.js`.
- **Playbills:** put the file in `images/playbills/` and write its name in the `playbill` field of the show (`data/shows.json`) or production (`data/productions.json`). A show uses its first production's playbill, else its own; a later production uses its own, else the show's. The cover's cards name a show each (`COVER_PLAYBILLS` in `js/config/images.js`) and use that show's playbill.
- **Colours:** edit `css/base.css`. Every other stylesheet uses its variables.

## Stylesheets

They are loaded in this order: `base.css` (tokens and page layout), `components.css`, `charts.css`, then one file per section in `css/sections/`. Each block in `components.css` and `charts.css` names the JS file it styles.
