// Dates in the data can be known to the day, the month or only the year.
// Each is turned into an interval on a fractional-year axis, so a year-only
// date is drawn as a whole year and never as a point on 1 January.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function isLeap(y) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

// "1962-08-21" -> { year, month, day, precision, t0, t1, t } where t0..t1 is
// the interval in fractional years and t its middle.
export function parseDate(str, precision) {
  if (!str) return null;
  const [y, m, d] = str.split("-").map(Number);
  const prec = precision || (d ? "day" : m ? "month" : "year");
  let t0, t1;
  if (prec === "day") {
    const start = Date.UTC(y, 0, 1);
    const doy = (Date.UTC(y, m - 1, d) - start) / 864e5;
    const len = isLeap(y) ? 366 : 365;
    t0 = y + doy / len;
    t1 = y + (doy + 1) / len;
  } else if (prec === "month") {
    t0 = y + (m - 1) / 12;
    t1 = y + m / 12;
  } else {
    t0 = y;
    t1 = y + 1;
  }
  return { year: y, month: m || null, day: d || null, precision: prec, t0, t1, t: (t0 + t1) / 2 };
}

// Shown only as precisely as it is known: "21 Aug 1962", "Aug 1962", "1962 (year only)".
export function formatDate(date) {
  if (!date) return "—";
  if (date.precision === "day") return `${date.day} ${MONTHS[date.month - 1]} ${date.year}`;
  if (date.precision === "month") return `${MONTHS[date.month - 1]} ${date.year}`;
  return `${date.year} (year only)`;
}
