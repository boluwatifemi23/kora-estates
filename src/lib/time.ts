// Times are Lagos wall-clock strings ("2027-01-09T09:00"), parsed as UTC so the server's timezone never shifts them.
// Kora sells on Saturdays too: working time is Monday to Saturday, 8:00 to 18:00.
export const HOLIDAYS = ["2026-12-25", "2026-12-26", "2027-01-01", "2027-03-26", "2027-03-29", "2027-05-01", "2027-06-12", "2027-10-01", "2027-12-25", "2027-12-26"];
export const DAY_START = 8;
export const DAY_END = 18;
export const DAY_HOURS = DAY_END - DAY_START;

export const parse = (s: string) => new Date(s.length === 16 ? s + ":00Z" : s.endsWith("Z") ? s : s + "Z");
export const stamp = (d: Date) => d.toISOString().slice(0, 16);
const ymd = (d: Date) => d.toISOString().slice(0, 10);

export const isWorkingDay = (d: Date) => d.getUTCDay() !== 0 && !HOLIDAYS.includes(ymd(d));

/** Working hours between two times (Mon–Sat, 8–18, holidays skipped). */
export function workingHoursBetween(from: string, to: string) {
  const a = parse(from).getTime();
  const b = parse(to).getTime();
  if (b <= a) return 0;
  let total = 0;
  const day = parse(from);
  day.setUTCHours(0, 0, 0, 0);
  while (day.getTime() <= b) {
    if (isWorkingDay(day)) {
      const s = day.getTime() + DAY_START * 3.6e6;
      const e = day.getTime() + DAY_END * 3.6e6;
      const overlap = Math.min(e, b) - Math.max(s, a);
      if (overlap > 0) total += overlap / 3.6e6;
    }
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return Math.round(total * 100) / 100;
}

/** The moment that is `hours` working hours after `from`. */
export function addWorkingHours(from: string, hours: number) {
  const d = parse(from);
  let left = hours * 60;
  // move into working time first
  for (let guard = 0; guard < 400 && left >= 0; guard++) {
    if (!isWorkingDay(d)) { d.setUTCDate(d.getUTCDate() + 1); d.setUTCHours(DAY_START, 0, 0, 0); continue; }
    const h = d.getUTCHours() + d.getUTCMinutes() / 60;
    if (h < DAY_START) { d.setUTCHours(DAY_START, 0, 0, 0); continue; }
    if (h >= DAY_END) { d.setUTCDate(d.getUTCDate() + 1); d.setUTCHours(DAY_START, 0, 0, 0); continue; }
    const room = (DAY_END - h) * 60;
    if (left <= room) { d.setUTCMinutes(d.getUTCMinutes() + Math.round(left)); return stamp(d); }
    left -= room;
    d.setUTCDate(d.getUTCDate() + 1);
    d.setUTCHours(DAY_START, 0, 0, 0);
  }
  return stamp(d);
}

export function addDays(s: string, n: number) {
  const d = parse(s);
  d.setUTCDate(d.getUTCDate() + n);
  return stamp(d);
}
export function addMinutes(s: string, n: number) {
  const d = parse(s);
  d.setUTCMinutes(d.getUTCMinutes() + n);
  return stamp(d);
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LONG_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const fmtDay = (s: string) => { const d = parse(s); return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
export const fmtLongDay = (s: string) => { const d = parse(s); return `${LONG_DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
export function fmtTime(s: string) {
  const d = parse(s);
  const h = d.getUTCHours();
  const m = d.getUTCMinutes();
  return `${((h + 11) % 12) + 1}${m ? ":" + String(m).padStart(2, "0") : ""}${h < 12 ? "am" : "pm"}`;
}
export const fmtWhen = (s: string, now: string) => `${s.slice(0, 10) === now.slice(0, 10) ? "Today" : fmtDay(s)}, ${fmtTime(s)}`;
export const weekday = (s: string) => parse(s).getUTCDay();
export const shortDay = (ymd: string) => { const d = parse(ymd.slice(0, 10) + "T00:00"); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
