/* Choices on the enquiry form. Keys are stored; labels are shown. */
export const BUDGETS = [
  { key: "u10", label: "Under ₦10m", min: 0, max: 10_000_000 },
  { key: "10-20", label: "₦10m to ₦20m", min: 10_000_000, max: 20_000_000 },
  { key: "20-40", label: "₦20m to ₦40m", min: 20_000_000, max: 40_000_000 },
  { key: "40-80", label: "₦40m to ₦80m", min: 40_000_000, max: 80_000_000 },
  { key: "80+", label: "Above ₦80m", min: 80_000_000, max: 1e12 },
] as const;
export const TIMELINES = [
  { key: "3m", label: "Within 3 months" },
  { key: "6m", label: "In 3 to 6 months" },
  { key: "later", label: "Later than 6 months" },
] as const;
export const PAYMENTS = [
  { key: "outright", label: "Pay outright" },
  { key: "plan", label: "Payment plan" },
  { key: "unsure", label: "Not sure yet" },
] as const;
export const SOURCES = ["ads", "social", "referral", "direct"] as const;
export const SOURCE_LABEL: Record<string, string> = { ads: "Ads", social: "Social media", referral: "Referral", direct: "Direct" };

export const PLANS = [
  { key: "outright", label: "Outright", months: 0, uplift: 0, deposit: 1 },
  { key: "6m", label: "6 months", months: 6, uplift: 0.075, deposit: 0.3 },
  { key: "12m", label: "12 months", months: 12, uplift: 0.15, deposit: 0.3 },
] as const;
export type PlanKey = (typeof PLANS)[number]["key"];

/** Total, deposit and monthly amount for a price on a plan. */
export function planFor(price: number, key: PlanKey) {
  const p = PLANS.find((x) => x.key === key)!;
  const total = Math.round(price * (1 + p.uplift));
  const deposit = Math.round(total * p.deposit);
  const monthly = p.months ? Math.round((total - deposit) / p.months) : 0;
  return { ...p, total, deposit, monthly };
}

export const STAGES = [
  { key: "new", label: "New enquiry", prob: 0.05 },
  { key: "contacted", label: "Contacted", prob: 0.15 },
  { key: "booked", label: "Inspection booked", prob: 0.3 },
  { key: "inspected", label: "Inspected", prob: 0.5 },
  { key: "offer", label: "Offer sent", prob: 0.7 },
  { key: "won", label: "Deposit paid", prob: 1 },
  { key: "lost", label: "Lost", prob: 0 },
] as const;
export type Stage = (typeof STAGES)[number]["key"];
export const STAGE_LABEL = Object.fromEntries(STAGES.map((s) => [s.key, s.label])) as Record<Stage, string>;
export const LOST_REASONS = ["Price", "Location", "Timing", "Bought elsewhere", "Not reachable", "Not serious"];
