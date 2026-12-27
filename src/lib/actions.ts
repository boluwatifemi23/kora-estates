"use server";
import { after } from "next/server";
import { enqueue, processQueue } from "./hubspot";
import { runDue } from "./automation";
import { ESTATES } from "./estates-data";
import { createEnquiry } from "./leads";
import { BUDGETS, PAYMENTS, TIMELINES } from "./options";
import { normalisePhone } from "./phone";
import { getNow } from "./settings";
import { slotLeft } from "./slots";

export type EnquiryResult = { ok: true; leadId: number } | { ok: false; errors: Record<string, string> };

const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);

/** The website's enquiry and inspection form. */
export async function submitEnquiry(fd: FormData): Promise<EnquiryResult> {
  // honeypot: real people never see or fill this field
  if (str(fd, "company")) return { ok: true, leadId: 0 };
  const errors: Record<string, string> = {};
  const name = str(fd, "name", 80);
  const phone = normalisePhone(str(fd, "phone", 30));
  const emailRaw = str(fd, "email", 120).toLowerCase();
  const email = emailRaw || null;
  const estate = str(fd, "estate");
  const unit = str(fd, "unit") || null;
  const budget = str(fd, "budget");
  const timeline = str(fd, "timeline");
  const payment = str(fd, "payment");
  const slot = str(fd, "slot") || null;
  const guests = Math.min(3, Math.max(1, Number(fd.get("guests")) || 1));

  if (name.split(/\s+/).filter(Boolean).length < 2) errors.name = "Please give your first and last name.";
  if (!phone) errors.phone = "Please give a phone number we can call, e.g. 0803 123 4567.";
  if (email && !/^\S+@\S+\.\S+$/.test(email)) errors.email = "That email doesn't look right.";
  const est = ESTATES.find((e) => e.slug === estate);
  if (!est) errors.estate = "Choose an estate.";
  if (est && unit && !est.units.some((u) => u.id === unit)) errors.unit = "Choose a plot or home type.";
  if (!BUDGETS.some((b) => b.key === budget)) errors.budget = "Choose a budget.";
  if (!TIMELINES.some((t) => t.key === timeline)) errors.timeline = "Choose when you plan to buy.";
  if (!PAYMENTS.some((p) => p.key === payment)) errors.payment = "Choose how you'd like to pay.";
  if (fd.get("consent") !== "on") errors.consent = "Please agree so we can contact you.";
  if (slot && (await slotLeft(slot)) < guests) errors.slot = "That inspection time just filled up. Please pick another.";
  if (Object.keys(errors).length) return { ok: false, errors };

  const utm: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign"]) { const v = str(fd, k, 80); if (v) utm[k] = v; }
  const ref = str(fd, "ref", 60);
  const referrer = str(fd, "referrer", 200);
  const source = ref ? "referral" : utm.utm_source ? (/social|organic/.test(utm.utm_medium ?? "") ? "social" : "ads") : /instagram|facebook|tiktok|twitter|x\.com|linkedin/.test(referrer) ? "social" : "direct";

  const now = await getNow();
  const r = await createEnquiry({ name, email, phone: phone!, estate, unit: unit ?? est!.units[0].id, budget, timeline, payment, message: str(fd, "message", 600), slot, guests, source, utm }, now, "live");
  // BR-07: into HubSpot. Saved first, sent after the buyer sees the thank-you page, retried if it fails.
  await runDue(now); // sends the welcome email straight away
  await enqueue("upsert_lead", r.leadId);
  after(() => processQueue(5).catch(() => {}));
  return { ok: true, leadId: r.leadId };
}
