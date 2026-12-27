import { and, asc, eq, isNull, lte, ne, notInArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { enqueue } from "./hubspot";
import { sendEmail, showWhatsApp, type Ctx } from "./email";
import { ESTATES } from "./estates-data";
import { getNow, getSetting, setSetting } from "./settings";
import { openSlots } from "./slots";
import { addDays, addWorkingHours, fmtDay, fmtLongDay, fmtTime, isWorkingDay, parse, stamp } from "./time";
import { prettyPhone } from "./phone";

const { leads, deals, activities, timers, enrolments, inspections, agents } = schema;

/* RULE-07: email days per grade. Step 0 goes out straight away. */
export const SEQUENCES: Record<string, { days: number[]; templates: string[] }> = {
  hot: { days: [0, 1, 3, 7], templates: ["welcome", "hot-1", "hot-3", "hot-7"] },
  warm: { days: [0, 2, 5, 10], templates: ["welcome", "warm-2", "warm-5", "warm-10"] },
  cold: { days: [0, 7, 21], templates: ["welcome", "cold-7", "cold-21"] },
};

/** Day n of a sequence: 10:00 that day, moved off Sundays and holidays. */
function stepTime(start: string, day: number) {
  if (day === 0) return start;
  const d = parse(addDays(start, day).slice(0, 10) + "T10:00");
  while (!isWorkingDay(d)) d.setUTCDate(d.getUTCDate() + 1);
  return stamp(d);
}

export async function ctxFor(leadId: number, now: string): Promise<{ lead: typeof leads.$inferSelect; ctx: Ctx; agent?: typeof agents.$inferSelect }> {
  const lead = (await db.select().from(leads).where(eq(leads.id, leadId)).get())!;
  const agent = lead.agentId ? await db.select().from(agents).where(eq(agents.id, lead.agentId)).get() : undefined;
  const e = ESTATES.find((x) => x.slug === lead.estate)!;
  const unit = e.units.find((u) => u.id === lead.unit) ?? e.units[0];
  const insp = await db.select().from(inspections).where(and(eq(inspections.leadId, leadId), eq(inspections.status, "booked"))).orderBy(asc(inspections.at)).get();
  const slots = insp ? [] : await openSlots(now);
  const at = insp?.at ?? slots[0]?.at;
  return {
    lead, agent,
    ctx: { first: lead.name.split(" ")[0], agent: agent?.name ?? "Your Kora agent", agentPhone: agent ? prettyPhone(agent.phone) : undefined, estate: e.name, area: e.area, price: unit.price, estateSlug: e.slug,
      slot: at ? (insp ? fmtTime(at) : `${fmtDay(at)} at ${fmtTime(at)}`) : undefined, slotLong: at ? `${fmtLongDay(at)} at ${fmtTime(at)}` : undefined },
  };
}

export async function enrol(leadId: number, grade: string, start: string) {
  const exists = await db.select().from(enrolments).where(and(eq(enrolments.leadId, leadId), isNull(enrolments.stoppedReason))).get();
  if (exists) return;
  await db.insert(enrolments).values({ leadId, sequence: grade, step: 0, nextAt: start });
}

export async function stopSequence(leadId: number, reason: string, now: string) {
  const open = await db.select().from(enrolments).where(and(eq(enrolments.leadId, leadId), isNull(enrolments.stoppedReason))).all();
  for (const e of open) {
    await db.update(enrolments).set({ stoppedReason: reason, nextAt: null }).where(eq(enrolments.id, e.id));
    if (e.step > 0 || reason !== "Finished") await db.insert(activities).values({ leadId, kind: "email", by: "System", note: `Email sequence stopped: ${reason}`, at: now });
  }
}

/** Confirmation now; reminders at 16:00 the day before and 07:00 on the day (RULE-08). */
export async function scheduleInspection(inspectionId: number, now: string) {
  const i = (await db.select().from(inspections).where(eq(inspections.id, inspectionId)).get())!;
  const eve = addDays(i.at, -1).slice(0, 10) + "T16:00";
  const morning = i.at.slice(0, 10) + "T07:00";
  const rows = [{ leadId: i.leadId, rule: `insp-eve:${i.id}`, dueAt: eve }, { leadId: i.leadId, rule: `insp-morning:${i.id}`, dueAt: morning }].filter((r) => r.dueAt > now);
  if (rows.length) await db.insert(timers).values(rows);
  const { lead, ctx } = await ctxFor(i.leadId, now);
  const r = await sendEmail({ leadId: lead.id, to: lead.email, template: "insp-confirm", ctx, at: now });
  await db.insert(activities).values({ leadId: lead.id, kind: "email", by: "System", note: `Emailed the inspection confirmation (${r.status === "sent" ? "delivered" : "shown on screen"})`, at: now });
}

async function nextAgentExcept(current: string | null) {
  const list = (await db.select().from(agents).where(and(eq(agents.role, "agent"), eq(agents.available, true))).all()).sort((a, b) => a.order - b.order);
  if (!list.length) return null;
  const i = list.findIndex((a) => a.id === current);
  return list[(i + 1) % list.length].id === current ? null : list[(i + 1) % list.length];
}

type Run = { reminders: number; reassigned: number; escalated: number; emails: number; inspections: number };

/** Runs every rule that has come due by `now`. Safe to call often (FR-18 to FR-28). */
export async function runDue(now?: string): Promise<Run> {
  now = now ?? (await getNow());
  const out: Run = { reminders: 0, reassigned: 0, escalated: 0, emails: 0, inspections: 0 };
  const limits = await getSetting("limits");

  // 1. First-call timers and reassignment (RULE-04, RULE-05)
  const due = await db.select().from(timers).where(and(isNull(timers.doneAt), lte(timers.dueAt, now))).orderBy(asc(timers.dueAt)).all();
  for (const t of due) {
    await db.update(timers).set({ doneAt: now }).where(eq(timers.id, t.id));
    const lead = await db.select().from(leads).where(eq(leads.id, t.leadId)).get();
    if (!lead) continue;
    if (t.rule === "first-call" || t.rule === "reassign") {
      if (lead.firstCallAt) continue;
      const open = await db.select().from(deals).where(and(eq(deals.leadId, lead.id), notInArray(deals.stage, ["won", "lost"]))).get();
      if (!open) continue;
      const agent = lead.agentId ? await db.select().from(agents).where(eq(agents.id, lead.agentId)).get() : undefined;
      const limit = limits[lead.grade as "hot"];
      if (t.rule === "first-call") {
        await db.insert(activities).values({ leadId: lead.id, kind: "reminder", by: "System", note: `First-call time passed. Reminded ${agent?.name ?? "the agent"}`, at: t.dueAt });
        await sendEmail({ leadId: lead.id, to: agent?.email ?? null, template: "agent-reminder", subject: `Call ${lead.name} now`, lines: [`Hi ${agent?.name.split(" ")[0] ?? "there"},`, `${lead.name} (${lead.grade}, score ${lead.score}) has not had a first call yet and the time limit has passed. Please call now.`, `If nobody calls within another ${limit < 10 ? `${limit} working hour${limit === 1 ? "" : "s"}` : "working day"}, the lead moves to the next agent.`], at: t.dueAt, internal: true });
        await db.insert(timers).values({ leadId: lead.id, rule: "reassign", dueAt: addWorkingHours(t.dueAt, limit) });
        out.reminders++;
      } else {
        const toManager = lead.moves >= 1;
        const next = toManager ? await db.select().from(agents).where(eq(agents.role, "manager")).get() : await nextAgentExcept(lead.agentId);
        if (!next) continue;
        await db.update(leads).set({ agentId: next.id, moves: lead.moves + 1, updatedAt: now }).where(eq(leads.id, lead.id));
        await db.insert(activities).values({ leadId: lead.id, kind: "assign", by: "System", note: toManager ? `Still no call after two moves. Escalated to ${next.name}` : `No call from ${agent?.name ?? "the agent"} in time. Moved to ${next.name}`, at: t.dueAt });
        await sendEmail({ leadId: lead.id, to: next.email, template: "agent-assigned", subject: `${toManager ? "Escalated" : "New lead"}: ${lead.name}`, lines: [`Hi ${next.name.split(" ")[0]},`, `${lead.name} (${lead.grade}, score ${lead.score}) is now yours${toManager ? " after two agents missed the first call" : ` because the first call was missed`}. Please call as soon as you can.`], at: t.dueAt, internal: true });
        if (!toManager) await db.insert(timers).values({ leadId: lead.id, rule: "first-call", dueAt: addWorkingHours(now, limit) });
        await enqueue("update_contact", lead.id);
        if (toManager) out.escalated++; else out.reassigned++;
      }
    } else if (t.rule.startsWith("insp-")) {
      const [kind, idStr] = t.rule.split(":");
      const insp = await db.select().from(inspections).where(eq(inspections.id, Number(idStr))).get();
      if (!insp || insp.status !== "booked") continue;
      const { ctx } = await ctxFor(lead.id, now);
      const template = kind === "insp-eve" ? "insp-eve" : "insp-morning";
      await sendEmail({ leadId: lead.id, to: lead.email, template, ctx, at: t.dueAt });
      await showWhatsApp(lead.id, lead.phone, template, kind === "insp-eve" ? `Hi ${ctx.first}, see you tomorrow at ${ctx.estate}, ${ctx.slotLong}. Reply if you need to move it.` : `Good morning ${ctx.first}, your ${ctx.estate} inspection is today at ${ctx.slot}. ${ctx.agent} will meet you.`, t.dueAt);
      await db.insert(activities).values({ leadId: lead.id, kind: "reminder", by: "System", note: kind === "insp-eve" ? "Sent the day-before inspection reminder" : "Sent the inspection-day reminder", at: t.dueAt });
      out.inspections++;
    }
  }

  // 2. Email sequences (RULE-07)
  const steps = await db.select().from(enrolments).where(and(isNull(enrolments.stoppedReason), lte(enrolments.nextAt, now))).all();
  for (const e of steps) {
    const lead = await db.select().from(leads).where(eq(leads.id, e.leadId)).get();
    if (!lead) continue;
    const seq = SEQUENCES[e.sequence];
    const open = await db.select().from(deals).where(and(eq(deals.leadId, lead.id), notInArray(deals.stage, ["won", "lost"]))).get();
    const booked = await db.select().from(inspections).where(and(eq(inspections.leadId, lead.id), ne(inspections.status, "cancelled"))).get();
    const stop = lead.optedOut ? "Unsubscribed" : !open ? "Deal closed" : booked && e.step > 0 ? "Inspection booked" : lead.firstCallAt && e.step > 0 ? "Agent reached them" : null;
    if (stop) { await stopSequence(lead.id, stop, now); continue; }
    const template = seq.templates[e.step];
    const sendAt = e.nextAt!;
    const { ctx } = await ctxFor(lead.id, now);
    const r = await sendEmail({ leadId: lead.id, to: lead.email, template, ctx, at: sendAt });
    await db.insert(activities).values({ leadId: lead.id, kind: "email", by: "System", note: `Emailed "${r.subject}" (${r.status === "sent" ? "delivered" : r.status === "held" ? "not sent: " + (r.note || "held") : r.status === "failed" ? "failed" : "shown on screen"})`, at: sendAt });
    out.emails++;
    const nextStep = e.step + 1;
    if (nextStep >= seq.days.length) await db.update(enrolments).set({ step: nextStep, nextAt: null, stoppedReason: "Finished" }).where(eq(enrolments.id, e.id));
    else await db.update(enrolments).set({ step: nextStep, nextAt: stepTime(lead.createdAt, seq.days[nextStep]) }).where(eq(enrolments.id, e.id));
  }
  if (out.reminders + out.reassigned + out.escalated + out.emails + out.inspections > 0) await setSetting("last_run", { at: now, ...out });
  return out;
}

/** Moves the demo clock forward and runs everything that became due. */
export async function advanceClock(hours: number) {
  const now = await getNow();
  const next = addWorkingHours(now, hours);
  await setSetting("now", next);
  const r = await runDue(next);
  return { now: next, ...r };
}
