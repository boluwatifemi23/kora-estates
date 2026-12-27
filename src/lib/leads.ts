import { and, eq, notInArray, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { scoreLead, type Grade } from "./scoring";
import { getSetting, setSetting } from "./settings";
import { addWorkingHours } from "./time";
import { ESTATES } from "./estates-data";
import { enrol, scheduleInspection, stopSequence } from "./automation";

const { leads, deals, activities, timers, inspections, agents } = schema;

export type EnquiryInput = {
  name: string; email: string | null; phone: string; estate: string; unit: string | null;
  budget: string; timeline: string; payment: string; message: string;
  slot: string | null; guests: number; source: string; utm: Record<string, string>;
};

export function unitPrice(estate: string, unit: string | null) {
  const e = ESTATES.find((x) => x.slug === estate);
  if (!e) return 0;
  return (e.units.find((u) => u.id === unit) ?? e.units[0]).price;
}

/** RULE-06: next available agent after the last one used, in a fixed order. */
export async function nextAgent() {
  const list = (await db.select().from(agents).where(and(eq(agents.role, "agent"), eq(agents.available, true))).all()).sort((a, b) => a.order - b.order);
  if (!list.length) return (await db.select().from(agents).where(eq(agents.role, "manager")).get())!;
  const last = await getSetting("rr_last");
  const i = list.findIndex((a) => a.id === last);
  const pick = list[(i + 1) % list.length];
  await setSetting("rr_last", pick.id);
  return pick;
}

export async function firstCallDue(grade: Grade, from: string) {
  const limits = await getSetting("limits");
  return addWorkingHours(from, limits[grade]);
}

/** Saves a website enquiry: dedupes, scores, assigns, opens a deal, books the inspection and starts the first-call timer. */
export async function createEnquiry(input: EnquiryInput, now: string, origin: "demo" | "live" = "live") {
  const [weights, bands] = await Promise.all([getSetting("weights"), getSetting("bands")]);
  const price = unitPrice(input.estate, input.unit);
  const wantsInspection = !!input.slot;
  const s = scoreLead({ ...input, price, wantsInspection }, weights, bands);

  const match = await db.select().from(leads).where(or(eq(leads.phone, input.phone), ...(input.email ? [eq(leads.email, input.email)] : []))).get();
  let leadId: number;
  let agentId: string;
  let isNew = false;

  if (match) {
    // BR-06 and BR-14: update the existing buyer, keep their agent
    leadId = match.id;
    agentId = match.agentId ?? (await nextAgent()).id;
    const best = s.score >= match.score ? s : { score: match.score, parts: JSON.parse(match.scoreParts), grade: match.grade as Grade };
    await db.update(leads).set({
      name: input.name, email: input.email ?? match.email, estate: input.estate, unit: input.unit, budget: input.budget, timeline: input.timeline,
      payment: input.payment, wantsInspection: wantsInspection || match.wantsInspection, message: input.message || match.message,
      score: best.score, scoreParts: JSON.stringify(best.parts), grade: best.grade, agentId, enquiries: match.enquiries + 1, updatedAt: now,
    }).where(eq(leads.id, leadId));
    await db.insert(activities).values({ leadId, kind: "enquiry", by: input.name, note: `Enquired again about ${ESTATES.find((e) => e.slug === input.estate)?.name}`, at: now });
  } else {
    isNew = true;
    const agent = await nextAgent();
    agentId = agent.id;
    const row = await db.insert(leads).values({
      name: input.name, email: input.email, phone: input.phone, estate: input.estate, unit: input.unit, budget: input.budget, timeline: input.timeline,
      payment: input.payment, wantsInspection, message: input.message, source: input.source, utm: JSON.stringify(input.utm),
      score: s.score, scoreParts: JSON.stringify(s.parts), grade: s.grade, agentId, origin, createdAt: now, updatedAt: now,
    }).returning().get();
    leadId = row.id;
    await db.insert(activities).values([
      { leadId, kind: "enquiry", by: input.name, note: `Enquired about ${ESTATES.find((e) => e.slug === input.estate)?.name}${wantsInspection ? " and booked an inspection" : ""}`, at: now },
      { leadId, kind: "assign", by: "System", note: `Scored ${s.score} (${s.grade}) and assigned to ${agent.name}`, at: now },
    ]);
    await db.insert(timers).values({ leadId, rule: "first-call", dueAt: await firstCallDue(s.grade, now) });
    await enrol(leadId, s.grade, now); // BR-17: the welcome email goes out on the next engine run
  }

  // one open deal per buyer and estate
  let deal = await db.select().from(deals).where(and(eq(deals.leadId, leadId), eq(deals.estate, input.estate), notInArray(deals.stage, ["won", "lost"]))).get();
  if (!deal) {
    deal = (await db.insert(deals).values({ leadId, estate: input.estate, stage: wantsInspection ? "booked" : "new", amount: price, plan: input.payment === "outright" ? "outright" : input.payment === "plan" ? "12m" : "outright", stageChangedAt: now, createdAt: now }).returning().get())!;
  } else if (wantsInspection && (deal.stage === "new" || deal.stage === "contacted")) {
    await db.update(deals).set({ stage: "booked", stageChangedAt: now }).where(eq(deals.id, deal.id));
  }
  if (input.slot) {
    const ins = (await db.insert(inspections).values({ leadId, dealId: deal.id, estate: input.estate, at: input.slot, guests: input.guests, status: "booked" }).returning().get())!;
    await db.insert(activities).values({ leadId, kind: "inspection", by: input.name, note: `Inspection booked for ${input.slot.replace("T", " at ")}`, at: now });
    await scheduleInspection(ins.id, now);
    if (!isNew) await stopSequence(leadId, "Inspection booked", now);
  }
  const agent = await db.select().from(agents).where(eq(agents.id, agentId)).get();
  return { leadId, isNew, agent, grade: s.grade };
}
