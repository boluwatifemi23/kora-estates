export const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
/** ₦18.5m style for cards and charts. */
export function nairaShort(n: number) {
  if (n >= 1e9) return `₦${+(n / 1e9).toFixed(2)}bn`;
  if (n >= 1e6) return `₦${+(n / 1e6).toFixed(1)}m`;
  if (n >= 1e3) return `₦${Math.round(n / 1e3)}k`;
  return `₦${n}`;
}
