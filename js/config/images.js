// Every picture on the page, in one place. Each is a labelled placeholder
// until an image is added: put the file in the folder named below and set
// its `src` to the file name.

// Cover: playbills scattered behind the title. Folder: images/playbills/
// x, y: left and top, in % of the screen; s: size relative to the base width;
// r: tilt in degrees.
export const COVER_PLAYBILLS = {
  folder: "images/playbills/",
  items: [
    { x: -4, y: -8, s: 1.1, r: -8 },
    { x: 17, y: 3, s: 0.92, r: 6 },
    { x: 39, y: -12, s: 1.0, r: -3 },
    { x: 62, y: 1, s: 1.15, r: 9 },
    { x: 83, y: -6, s: 1.0, r: -6 },
    { x: -7, y: 33, s: 1.05, r: 5 },
    { x: 85, y: 30, s: 1.2, r: -9 },
    { x: 2, y: 63, s: 1.15, r: -4 },
    { x: 23, y: 71, s: 0.95, r: 8 },
    { x: 45, y: 75, s: 1.1, r: -7 },
    { x: 66, y: 64, s: 1.0, r: 4 },
    { x: 87, y: 69, s: 1.05, r: 10 },
  ],
};

// Intro: four pictures for each paragraph, in the corners, in the order they
// come up: top left, top right, bottom left, bottom right. Folder: images/intro/
export const INTRO_PICTURES = {
  folder: "images/intro/",
  brazil: [
    { label: "Football" },
    { label: "Samba" },
    { label: "Beaches" },
    { label: "Carnival" },
  ],
  theatre: [
    { label: "Wicked" },
    { label: "Beetlejuice" },
    { label: "The Phantom of the Opera" },
    { label: "Audience" },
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
