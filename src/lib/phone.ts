/** Normalise Nigerian numbers to +234XXXXXXXXXX. Returns null when it can't be a valid number. */
export function normalisePhone(raw: string) {
  const d = raw.replace(/[^\d+]/g, "");
  let n = d;
  if (n.startsWith("+")) n = n.slice(1);
  if (n.startsWith("00")) n = n.slice(2);
  if (n.startsWith("0") && n.length === 11) n = "234" + n.slice(1);
  if (n.length === 10 && /^[789]/.test(n)) n = "234" + n;
  if (n.startsWith("234") && n.length === 13) return "+" + n;
  if (n.length >= 10 && n.length <= 15 && !n.startsWith("234")) return "+" + n; // diaspora numbers
  return null;
}
export const prettyPhone = (p: string) => (p.startsWith("+234") ? `0${p.slice(4, 7)} ${p.slice(7, 10)} ${p.slice(10)}` : p);
