"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { after } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { enqueue, processQueue } from "./hubspot";
import { LOST_REASONS, STAGE_LABEL, STAGES, type Stage } from "./options";
import { getNow } from "./settings";
import { slotLeft } from "./slots";
import { CALL_OUTCOMES, WA_TEMPLATES } from "./templates";
import { canAct, canSeeLead, getViewer, PERSONAS } from "./viewer";
import { fmtDay, fmtTime } from "./time";

type R = { ok: boolean; message?: string };
const { leads, deals, activities, timers, inspections, agents } = schema;

async function guard(leadId: number) {
  const v = await getViewer();
  const lead = await db.select().from(leads).where(eq(leads.id, leadId)).get();
  if (!lead) throw new Error("Lead not found.");
  if (!canAct(v)) throw new Error("Marketing can view but not change leads.");
  if (!canSeeLead(v, lead.agentId)) throw new Error("This lead belongs to another agent.");
  return { v, lead, now: await getNow() };
}
function sync(leadId: number, op: "update_contact" | "update_deal" | "upsert_lead") {
  return enqueue(op, leadId).then(() => after(() => processQueue(5).catch(() => {})));
}
function done(leadId?: number) {
  revalidatePath("/console", "layout");
  if (leadId) revalidatePath(`/console/leads/${leadId}`);
}
const wrap = async (fn: () => Promise<R | void>): Promise<R> => { try { return (await fn()) ?? { ok: true }; } catch (e) { return { ok: false, message: (e as Error).message }; } };

export async function setViewAs(id: string) {
  if (!PERSONAS.some((p) => p.id === id)) return;
  (await cookies()).set("kora_as", id, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
  revalidatePath("/console", "layout");
}

/** First contact made: close the first-call timer and move a new deal to Contacted. */
async function markContacted(leadId: number, by: string, now: string) {
  const lead = (await db.select().from(leads).where(eq(leads.id, leadId)).get())!;
  if (!lead.firstCallAt) await db.update(leads).set({ firstCallAt: now, updatedAt: now }).where(eq(leads.id, leadId));
  await db.update(timers).set({ doneAt: now }).where(and(eq(timers.leadId, leadId), eq(timers.rule, "first-call"), isNull(timers.doneAt)));
  const open = await db.select().from(deals).where(and(eq(deals.leadId, leadId), eq(deals.stage, "new"))).all();
  for (const d of open) {
    await db.update(deals).set({ stage: "contacted", stageChangedAt: now }).where(eq(deals.id, d.id));
    await db.insert(activities).values({ leadId, kind: "stage", by, note: "Moved to Contacted", at: now });
  }
  return open.length > 0;
}

export async function logCall(leadId: number, outcome: string, note: string) {
  return wrap(async () => {
    const { v, now } = await guard(leadId);
    const o = CALL_OUTCOMES.find((x) => x.key === outcome);
    if (!o) return { ok: false, message: "Choose how the call went." };
    await db.insert(activities).values({ leadId, kind: "call", by: v.name, note: `${o.label}${note.trim() ? `: ${note.trim().slice(0, 300)}` : ""}`, at: now });
    let moved = false;
    if (o.reached) moved = await markContacted(leadId, v.name, now);
    await sync(leadId, moved ? "update_deal" : "update_contact");
    done(leadId);
    return { ok: true, message: o.reached ? (moved ? "Call logged. Moved to Contacted and the first-call timer stopped." : "Call logged.") : "Call logged. Try again later, or send a WhatsApp." };
  });
}

export async function logWhatsApp(leadId: number, template: string) {
  return wrap(async () => {
    const { v, now } = await guard(leadId);
    const t = WA_TEMPLATES.find((x) => x.key === template);
    await db.insert(activities).values({ leadId, kind: "whatsapp", by: v.name, note: `Sent WhatsApp: ${t?.label ?? template}`, at: now });
    done(leadId);
  });
}

export async function addNote(leadId: number, note: string) {
  return wrap(async () => {
    const { v, now } = await guard(leadId);
    if (note.trim().length < 2) return { ok: false, message: "Write a note first." };
    await db.insert(activities).values({ leadId, kind: "note", by: v.name, note: note.trim().slice(0, 600), at: now });
    done(leadId);
  });
}

export async function moveStage(dealId: number, stage: Stage, reason?: string) {
  return wrap(async () => {
    const d = await db.select().from(deals).where(eq(deals.id, dealId)).get();
    if (!d) return { ok: false, message: "Deal not found." };
    const { v, now } = await guard(d.leadId);
    if (!STAGES.some((s) => s.key === stage) || d.stage === stage) return { ok: true };
    if (stage === "lost" && !LOST_REASONS.includes(reason ?? "")) return { ok: false, message: "Choose why it was lost." };
    await db.update(deals).set({ stage, stageChangedAt: now, lostReason: stage === "lost" ? reason : null, closedAt: stage === "won" || stage === "lost" ? now : null }).where(eq(deals.id, dealId));
    await db.insert(activities).values({ leadId: d.leadId, kind: "stage", by: v.name, note: stage === "lost" ? `Closed as lost: ${reason}` : `Moved to ${STAGE_LABEL[stage]}`, at: now });
    if (stage !== "new" && stage !== "lost") await markContacted(d.leadId, v.name, now);
    if (stage === "lost" || stage === "won") await db.update(timers).set({ doneAt: now }).where(and(eq(timers.leadId, d.leadId), isNull(timers.doneAt)));
    if (stage === "lost") await db.update(inspections).set({ status: "cancelled" }).where(and(eq(inspections.dealId, dealId), eq(inspections.status, "booked")));
    await sync(d.leadId, "update_deal");
    done(d.leadId);
  });
}

export async function reassign(leadId: number, agentId: string, reason: string) {
  return wrap(async () => {
    const { v, lead, now } = await guard(leadId);
    if (v.role !== "manager") return { ok: false, message: "Only the sales manager can reassign leads." };
    if (reason.trim().length < 3) return { ok: false, message: "Give a short reason for the move." };
    const to = await db.select().from(agents).where(eq(agents.id, agentId)).get();
    if (!to || to.role === "marketing" || to.id === lead.agentId) return { ok: false, message: "Choose a different agent." };
    const from = lead.agentId ? await db.select().from(agents).where(eq(agents.id, lead.agentId)).get() : undefined;
    await db.update(leads).set({ agentId, updatedAt: now }).where(eq(leads.id, leadId));
    await db.insert(activities).values({ leadId, kind: "assign", by: v.name, note: `Reassigned from ${from?.name ?? "nobody"} to ${to.name}: ${reason.trim().slice(0, 200)}`, at: now });
    await sync(leadId, "update_contact");
    done(leadId);
  });
}

export async function bookInspection(leadId: number, at: string, guests: number) {
  return wrap(async () => {
    const { v, lead, now } = await guard(leadId);
    if (at <= now) return { ok: false, message: "Pick a time in the future." };
    if ((await slotLeft(at)) < guests) return { ok: false, message: "That time is full. Pick another." };
    let deal = await db.select().from(deals).where(and(eq(deals.leadId, leadId), eq(deals.estate, lead.estate))).get();
    if (!deal || deal.stage === "won" || deal.stage === "lost") {
      deal = (await db.insert(deals).values({ leadId, estate: lead.estate, stage: "booked", amount: 0, plan: "outright", stageChangedAt: now, createdAt: now }).returning().get())!;
    }
    await db.update(inspections).set({ status: "cancelled" }).where(and(eq(inspections.leadId, leadId), eq(inspections.status, "booked")));
    await db.insert(inspections).values({ leadId, dealId: deal.id, estate: lead.estate, at, guests, status: "booked" });
    await db.insert(activities).values({ leadId, kind: "inspection", by: v.name, note: `Inspection booked for ${fmtDay(at)}, ${fmtTime(at)}`, at: now });
    if (["new", "contacted"].includes(deal.stage)) {
      await db.update(deals).set({ stage: "booked", stageChangedAt: now }).where(eq(deals.id, deal.id));
      await db.insert(activities).values({ leadId, kind: "stage", by: v.name, note: "Moved to Inspection booked", at: now });
    }
    await markContacted(leadId, v.name, now);
    await sync(leadId, "update_deal");
    done(leadId);
  });
}

export async function markInspection(inspectionId: number, status: "attended" | "noshow") {
  return wrap(async () => {
    const i = await db.select().from(inspections).where(eq(inspections.id, inspectionId)).get();
    if (!i) return { ok: false, message: "Inspection not found." };
    const { v, now } = await guard(i.leadId);
    await db.update(inspections).set({ status }).where(eq(inspections.id, inspectionId));
    const d = await db.select().from(deals).where(eq(deals.id, i.dealId)).get();
    const next: Stage = status === "attended" ? "inspected" : "contacted";
    await db.insert(activities).values({ leadId: i.leadId, kind: "inspection", by: v.name, note: status === "attended" ? "Attended the inspection" : "Did not come to the inspection", at: now });
    if (d && d.stage !== "won" && d.stage !== "lost" && d.stage !== next) {
      await db.update(deals).set({ stage: next, stageChangedAt: now }).where(eq(deals.id, d.id));
      await db.insert(activities).values({ leadId: i.leadId, kind: "stage", by: v.name, note: `Moved to ${STAGE_LABEL[next]}`, at: now });
    }
    await sync(i.leadId, "update_deal");
    done(i.leadId);
  });
}
