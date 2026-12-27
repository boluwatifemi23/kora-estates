import { BUDGETS } from "./options";
import { DEFAULTS } from "./defaults";

export type ScoreInput = { budget: string; price: number; timeline: string; payment: string; wantsInspection: boolean; source: string; email?: string | null; phone?: string | null };
export type Grade = "hot" | "warm" | "cold";

/** RULE-02 and RULE-03: a score out of 100, its parts (so the reasons can be shown) and a grade. */
export function scoreLead(i: ScoreInput, w = DEFAULTS.weights, bands = DEFAULTS.bands) {
  const parts: [string, number][] = [];
  const band = BUDGETS.find((b) => b.key === i.budget);
  if (band && band.max >= i.price) parts.push(["Budget fits the estate", w.budget]);
  if (i.timeline === "3m") parts.push(["Buying within 3 months", w.timeline3m]);
  else if (i.timeline === "6m") parts.push(["Buying in 3 to 6 months", w.timeline6m]);
  else if (i.timeline === "later") parts.push(["Buying later than 6 months", w.timelineLater]);
  if (i.wantsInspection) parts.push(["Wants an inspection", w.inspection]);
  if (i.payment === "outright") parts.push(["Paying outright", w.outright]);
  else if (i.payment === "plan") parts.push(["On a payment plan", w.plan]);
  if (i.source === "referral") parts.push(["Came by referral", w.referral]);
  else if (i.source === "ads" || i.source === "social") parts.push(["Came from ads or social", w.adsSocial]);
  if (i.email && i.phone) parts.push(["Gave phone and email", w.both]);
  const score = Math.min(100, parts.reduce((s, [, p]) => s + p, 0));
  const grade: Grade = score >= bands.hot ? "hot" : score >= bands.warm ? "warm" : "cold";
  return { score, parts, grade };
}

export const GRADE_LABEL: Record<Grade, string> = { hot: "Hot", warm: "Warm", cold: "Cold" };
