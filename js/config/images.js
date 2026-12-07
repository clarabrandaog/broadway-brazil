// Every picture on the page, in one place. Each is a labelled placeholder
// until an image is added: for the intro, put the file in the folder named
// below and set its `src` to the file name; playbills come from the data.

// Cover: playbills scattered behind the title.
// show: a show id in data/shows.json; the card shows that show's playbill
// (its "playbill" field, as in the story chart), or its title until one is set.
// x, y: left and top, in % of the screen; s: size relative to the base width;
// r: tilt in degrees.
export const COVER_PLAYBILLS = {
  items: [
    { show: "my-fair-lady", x: -4, y: -8, s: 1.1, r: -8 },
    { show: "hair", x: 17, y: 3, s: 0.92, r: 6 },
    { show: "les-miserables", x: 39, y: -12, s: 1.0, r: -3 },
    { show: "wicked", x: 62, y: 1, s: 1.15, r: 9 },
    { show: "chicago", x: 83, y: -6, s: 1.0, r: -6 },
    { show: "phantom-of-the-opera", x: -7, y: 33, s: 1.05, r: 5 },
    { show: "lion-king", x: 85, y: 30, s: 1.2, r: -9 },
    { show: "jesus-christ-superstar", x: 2, y: 63, s: 1.15, r: -4 },
    { show: "kiss-me-kate", x: 23, y: 71, s: 0.95, r: 8 },
    { show: "mamma-mia", x: 45, y: 75, s: 1.1, r: -7 },
    { show: "cats", x: 66, y: 64, s: 1.0, r: 4 },
    { show: "yank", x: 87, y: 69, s: 1.05, r: 10 },
  ],
};

// Intro: four pictures for each paragraph, in the corners, in the order they
// come up: top left, top right, bottom left, bottom right. Behind them, a
// fainter layer of four more (…Back): left, right, top and bottom of the text.
// Folder: images/intro/. Best at 4:3, about 1600 × 1200 px.
export const INTRO_PICTURES = {
  folder: "images/intro/",
  brazil: [
    { label: "Football", src: "futebol.png" },
    { label: "Samba", src: "samba.png" },
    { label: "Beaches", src: "praia.png" },
    { label: "Carnival", src: "cristo.png" },
  ],
  brazilBack: [
    { label: "Amazonia", src: "amazonia.png" },
    { label: "São Paulo", src: "sao-paulo.png" },
    { label: "Festa junina", src: "festa-junina.png"},
    { label: "Bossa nova", src: "bossa-nova.png" },
  ],
  theatre: [
    { label: "Wicked", src: "wicked.png" },
    { label: "yank", src: "yank.png" },
    { label: "hairspray", src: "hairspray.png" },
    { label: "se essa lua", src: "se-essa.png" },
  ],
  theatreBack: [
    { label: "beetlejuice", src: "beetlejuice.png" },
    { label: "phantom", src: "phantom.png" },
    { label: "Theatre front", src: "matilda.png" },
    { label: "Rehearsal", src: "spongebob.png" },
  ],
};

// Story chart: the playbill of each show and production. They come from the
// "playbill" field in data/shows.json and data/productions.json (filled in by
// data/load.js): a file name in the folder below, e.g. "my-fair-lady.jpg", or a
// path or URL with a "/" in it, used as it is. A show or production with no
// playbill gets a placeholder with its title.
export const SHOW_PLAYBILLS = {
  folder: "images/playbills/",
  byId: {},
};

export function setPlaybills(byId) {
  SHOW_PLAYBILLS.byId = byId;
}

// The image address for a show id or production id, or null.
export function playbillFor(id) {
  const file = SHOW_PLAYBILLS.byId[id];
  if (!file) return null;
  return file.includes("/") ? file : SHOW_PLAYBILLS.folder + file;
}
