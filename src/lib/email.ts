import { createHmac } from "node:crypto";
import { db, schema } from "@/db";
import { getSetting, setSetting } from "./settings";
import { naira } from "./money";

/* Every email is written to the messages table first. It is sent for real only to OWNER_EMAIL,
   because Resend's free test sender can only deliver to the account owner (BR-19). */

export const siteUrl = () =>
  process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
const SECRET = () => process.env.CRON_SECRET || process.env.RESEND_API_KEY || "kora-demo-secret";
export const unsubToken = (leadId: number) => createHmac("sha256", SECRET()).update(`unsub:${leadId}`).digest("hex").slice(0, 24);
export const ownerEmail = () => (process.env.OWNER_EMAIL ?? "").trim().toLowerCase();
export const emailMode = () => (process.env.RESEND_API_KEY && ownerEmail() ? "live" : "screen");
const DAILY_CAP = 90;

export type Ctx = { first: string; agent: string; agentPhone?: string; estate: string; area: string; price: number; slot?: string; slotLong?: string; estateSlug: string };

type T = { subject: (c: Ctx) => string; lines: (c: Ctx) => string[]; cta?: (c: Ctx) => [string, string] };
export const TEMPLATES: Record<string, T> = {
  welcome: {
    subject: (c) => `${c.estate}: your brochure and next steps`,
    lines: (c) => [`Hi ${c.first},`, `Thank you for asking about ${c.estate} in ${c.area}. Prices start from ${naira(c.price)}, with payment plans of up to 12 months.`, `${c.agent} is your agent and will call you during working hours. If it's easier, reply to this email with a good time to talk.`],
    cta: (c) => ["See prices and the site plan", `/estates/${c.estateSlug}`],
  },
  "hot-1": {
    subject: (c) => `Quick question about ${c.estate}`,
    lines: (c) => [`Hi ${c.first},`, `${c.agent} here. Which would suit you best at ${c.estate}: building soon, or holding the land while the area grows? Knowing that helps me show you the right plot.`],
  },
  "hot-3": {
    subject: () => `Come and stand on the land`,
    lines: (c) => [`Hi ${c.first},`, `The best way to decide is to stand on the land. We run inspections on Saturdays at 10am and 1pm, and Wednesdays at 11am${c.slot ? `. The next free one is ${c.slot}` : ""}.`, `We drive you round, show you the survey plan, and answer every question.`],
    cta: (c) => ["Book an inspection", `/estates/${c.estateSlug}#enquire`],
  },
  "hot-7": {
    subject: (c) => `Still thinking about ${c.estate}?`,
    lines: (c) => [`Hi ${c.first},`, `No pressure at all. If the timing or the budget has changed, tell me and I'll suggest a plot or plan that fits. Our 12-month plan starts with a 30% deposit.`],
    cta: (c) => ["Work out your payments", `/estates/${c.estateSlug}`],
  },
  "warm-2": {
    subject: (c) => `What ${c.estate} costs, month by month`,
    lines: (c) => [`Hi ${c.first},`, `Most of our buyers use a payment plan: 30% now, the rest over 6 or 12 months. Your price is locked once your deposit is in.`],
    cta: (c) => ["Try the payment calculator", `/estates/${c.estateSlug}`],
  },
  "warm-5": {
    subject: () => `Come and see it in person`,
    lines: (c) => [`Hi ${c.first},`, `When you're ready, we'd love to show you ${c.estate}. Inspections run on Saturdays at 10am and 1pm, and Wednesdays at 11am${c.slot ? `. The next free one is ${c.slot}` : ""}.`],
    cta: (c) => ["Book an inspection", `/estates/${c.estateSlug}#enquire`],
  },
  "warm-10": {
    subject: (c) => `${c.first}, shall we keep your enquiry open?`,
    lines: (c) => [`Hi ${c.first},`, `I don't want to fill your inbox. If ${c.estate} is still on your list, reply "yes" and ${c.agent} will call. If not, no problem at all.`],
  },
  "cold-7": {
    subject: () => `Buying land in Lagos: three questions to ask`,
    lines: (c) => [`Hi ${c.first},`, `Wherever you buy, ask to see the survey plan, ask who owns the title, and ask what happens after your deposit. We're happy to answer all three for ${c.estate}.`],
  },
  "cold-21": {
    subject: () => `New phases and prices at Kora Estates`,
    lines: (c) => [`Hi ${c.first},`, `A quick update: we have new plots and homes across Ibeju-Lekki, Epe, Ajah and Sangotedo. Have a look when it suits you.`],
    cta: () => ["See all estates", `/#estates`],
  },
  "insp-confirm": {
    subject: (c) => `Inspection booked: ${c.slotLong}`,
    lines: (c) => [`Hi ${c.first},`, `You're booked to see ${c.estate} on ${c.slotLong}. ${c.agent} will meet you there.`, `We'll remind you the day before and on the morning.`],
  },
  "insp-eve": {
    subject: () => `See you tomorrow`,
    lines: (c) => [`Hi ${c.first},`, `A reminder that your ${c.estate} inspection is tomorrow, ${c.slotLong}. Wear comfortable shoes. If you can't make it, reply and we'll move it.`],
  },
  "insp-morning": {
    subject: () => `Your inspection is today`,
    lines: (c) => [`Good morning ${c.first},`, `Your ${c.estate} inspection is today at ${c.slot}. ${c.agent}${c.agentPhone ? ` (${c.agentPhone})` : ""} will meet you.`],
  },
  reschedule: {
    subject: () => `Sorry we missed you`,
    lines: (c) => [`Hi ${c.first},`, `We missed you at the ${c.estate} inspection. It happens. Shall we find another Saturday?`],
    cta: (c) => ["Pick a new time", `/estates/${c.estateSlug}#enquire`],
  },
};
export const TEMPLATE_LABEL: Record<string, string> = {
  welcome: "Welcome and brochure", "hot-1": "Hot: day 1", "hot-3": "Hot: day 3", "hot-7": "Hot: day 7", "warm-2": "Warm: day 2", "warm-5": "Warm: day 5", "warm-10": "Warm: day 10",
  "cold-7": "Cold: day 7", "cold-21": "Cold: day 21", "insp-confirm": "Inspection confirmed", "insp-eve": "Reminder: day before", "insp-morning": "Reminder: on the day", reschedule: "Missed inspection",
  "agent-reminder": "To agent: first call due", "agent-assigned": "To agent: lead reassigned",
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Plum and lime email in table layout, so it renders in Gmail and Outlook. */
export function renderEmail(lines: string[], cta: [string, string] | undefined, leadId: number | null) {
  const base = siteUrl();
  const p = lines.map((l) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#17131c">${esc(l)}</p>`).join("");
  const button = cta ? `<p style="margin:24px 0 8px"><a href="${base}${cta[1]}" style="display:inline-block;background:#c6f432;color:#160a22;font-weight:700;text-decoration:none;padding:14px 22px;border-radius:999px;font-size:15px">${esc(cta[0])}</a></p>` : "";
  const unsub = leadId ? `<a href="${base}/unsubscribe?l=${leadId}&t=${unsubToken(leadId)}" style="color:#a98bc9">Unsubscribe</a> · ` : "";
  return `<!doctype html><html><body style="margin:0;background:#f7f6f3;font-family:Manrope,Segoe UI,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f6f3;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:20px;overflow:hidden">
<tr><td style="background:#2b1640;padding:22px 28px"><span style="display:inline-block;background:#c6f432;color:#2b1640;font-weight:800;border-radius:8px;padding:4px 9px;margin-right:8px">K</span><span style="color:#ffffff;font-family:Georgia,serif;font-size:20px">Kora Estates</span></td></tr>
<tr><td style="height:4px;background:#c6f432;font-size:0">&nbsp;</td></tr>
<tr><td style="padding:28px">${p}${button}</td></tr>
<tr><td style="padding:18px 28px;background:#f5f1f9;font-size:12px;line-height:1.6;color:#625c69">${unsub}Kora Estates is a fictional developer in a demo built by Aguedu Uchechukwu Gloria.</td></tr>
</table></td></tr></table></body></html>`;
}

async function capOk() {
  const today = new Date().toISOString().slice(0, 10);
  const c = (await getSetting("email_day")) as { day: string; n: number };
  const n = c.day === today ? c.n : 0;
  if (n >= DAILY_CAP) return false;
  await setSetting("email_day", { day: today, n: n + 1 });
  return true;
}

/** Writes the email, and sends it through Resend when it's going to the owner. */
/** Fills {first}, {agent}, {estate}, {area}, {price} and {slot} in a template the manager edited. */
export function fill(text: string, c: Ctx) {
  return text.replace(/\{(first|agent|estate|area|price|slot)\}/g, (_, k: string) => (k === "price" ? naira(c.price) : k === "slot" ? (c.slotLong ?? c.slot ?? "the next inspection") : String((c as Record<string, unknown>)[k] ?? "")));
}
export const defaultText = (key: string, c: Ctx) => ({ subject: TEMPLATES[key].subject(c), body: TEMPLATES[key].lines(c).join("\n\n") });

export async function sendEmail(o: { leadId: number; to: string | null; template: string; ctx?: Ctx; subject?: string; lines?: string[]; at: string; internal?: boolean }) {
  const t = TEMPLATES[o.template];
  const custom = !o.internal && o.ctx ? (await getSetting("templates"))[o.template] : undefined;
  const subject = o.subject ?? (custom ? fill(custom.subject, o.ctx!) : t.subject(o.ctx!));
  const lines = o.lines ?? (custom ? fill(custom.body, o.ctx!).split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean) : t.lines(o.ctx!));
  const html = renderEmail(lines, t?.cta?.(o.ctx!), o.internal ? null : o.leadId);
  const to = (o.to ?? "").toLowerCase();
  let status: "sent" | "shown" | "held" | "failed" = "shown";
  let note = "";
  if (!to) { status = "held"; note = "No email address"; }
  else if (emailMode() === "live" && to === ownerEmail()) {
    if (!(await capOk())) { status = "held"; note = "Daily limit of 90 reached"; }
    else {
      try {
        const r = await fetch(process.env.RESEND_BASE ?? "https://api.resend.com/emails", {
          method: "POST", headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({ from: "Kora Estates <onboarding@resend.dev>", to: [to], subject, html }), signal: AbortSignal.timeout(10000),
        });
        if (r.ok) status = "sent"; else { status = "failed"; note = `Resend ${r.status}: ${(await r.text()).slice(0, 160)}`; }
      } catch (e) { status = "failed"; note = (e as Error).message; }
    }
  }
  await db.insert(schema.messages).values({ leadId: o.leadId, channel: "email", template: o.template, subject, body: html, to: to || "(none)", status, at: o.at });
  return { status, note, subject };
}

export async function showWhatsApp(leadId: number, to: string, template: string, text: string, at: string) {
  await db.insert(schema.messages).values({ leadId, channel: "whatsapp", template, subject: "", body: text, to, status: "shown", at });
}
