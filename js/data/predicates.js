// Tests on a crossing, for choosing which shows a story scene shows or lights.

export const opened = (c) => c.status === "opened";
export const openedBy = (to) => (c) => opened(c) && c.opened.year <= to;
export const openedIn = (from, to) => (c) => opened(c) && c.opened.year >= from && c.opened.year <= to;
export const waitOf = (c) => c.opened.year - c.originYear;
export const is = (id) => (c) => c.id === id;
