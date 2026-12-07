// Small text helpers shared by components.

// Escape text before putting it inside HTML.
export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
}

// "1 year", "3 years".
export function plural(n, one, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

export const yearsLabel = (n) => plural(n, "year");
