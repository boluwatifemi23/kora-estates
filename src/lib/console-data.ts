import { and, asc, desc, eq, gte, isNull, like, notInArray, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Viewer } from "./viewer";
import { addDays, workingHoursBetween } from "./time";

const { leads, deals, activities, timers, inspections, agents, hubspotSync } = schema;
const mine = (v: Viewer) => (v.role === "agent" ? [eq(leads.agentId, v.id)] : []);

export type QueueItem = {
  key: string; leadId: number; name: string; phone: string; estate: string; grade: string; score: number; agentId: string | null;
  dealId?: number; stage?: string; amount?: number; kind: "late" | "call" | "inspection-today" | "inspection-mark" | "inspection-soon" | "offer" | "chase" | "follow";
  title: string; when: string; urgent: boolean; inspectionId?: number;
};

/** The agent's to-do list, most urgent first (FR-29). */
export async function getQueue(v: Viewer, now: string) {
  const today = now.slice(0, 10);
  const [openTimers, insp, open, lastActs] = await Promise.all([
    db.select({ t: timers, l: leads }).from(timers).innerJoin(leads, eq(leads.id, timers.leadId)).where(and(isNull(timers.doneAt), eq(timers.rule, "first-call"), ...mine(v))).all(),
    db.select({ i: inspections, l: leads }).from(inspections).innerJoin(leads, eq(leads.id, inspections.leadId)).where(and(eq(inspections.status, "booked"), ...mine(v))).all(),
    db.select({ d: deals, l: leads }).from(deals).innerJoin(leads, eq(leads.id, deals.leadId)).where(and(notInArray(deals.stage, ["won", "lost"]), ...mine(v))).all(),
    db.select({ leadId: activities.leadId, at: sql<string>`max(${activities.at})` }).from(activities).groupBy(activities.leadId).all(),
  ]);
  const last = Object.fromEntries(lastActs.map((a) => [a.leadId, a.at]));
  const dealOf = Object.fromEntries(open.map((o) => [o.l.id, o.d]));
  const items: QueueItem[] = [];
  const base = (l: typeof leads.$inferSelect) => ({ leadId: l.id, name: l.name, phone: l.phone, estate: l.estate, grade: l.grade, score: l.score, agentId: l.agentId, dealId: dealOf[l.id]?.id, stage: dealOf[l.id]?.stage, amount: dealOf[l.id]?.amount });

  for (const { t, l } of openTimers) {
    const late = t.dueAt < now;
    items.push({ ...base(l), key: `t${t.id}`, kind: late ? "late" : "call", title: late ? "First call is late" : "Make the first call", when: t.dueAt, urgent: late });
  }
  for (const { i, l } of insp) {
    const day = i.at.slice(0, 10);
    if (i.at < now) items.push({ ...base(l), key: `i${i.id}`, kind: "inspection-mark", title: "Did they come to the inspection?", when: i.at, urgent: true, inspectionId: i.id });
    else if (day === today) items.push({ ...base(l), key: `i${i.id}`, kind: "inspection-today", title: "Inspection today", when: i.at, urgent: false, inspectionId: i.id });
    else if (i.at < addDays(now, 7)) items.push({ ...base(l), key: `i${i.id}`, kind: "inspection-soon", title: "Inspection coming up", when: i.at, urgent: false, inspectionId: i.id });
  }
  for (const { d, l } of open) {
    const quiet = workingHoursBetween(last[l.id] ?? d.stageChangedAt, now);
    if (d.stage === "inspected" && workingHoursBetween(d.stageChangedAt, now) >= 10) items.push({ ...base(l), key: `o${d.id}`, kind: "offer", title: "Send the offer", when: d.stageChangedAt, urgent: true });
    else if (d.stage === "offer" && quiet >= 30) items.push({ ...base(l), key: `c${d.id}`, kind: "chase", title: "Follow up the offer", when: last[l.id] ?? d.stageChangedAt, urgent: false });
    else if (d.stage === "contacted" && quiet >= 50 && !insp.some((x) => x.l.id === l.id)) items.push({ ...base(l), key: `f${d.id}`, kind: "follow", title: "No contact for a week", when: last[l.id] ?? d.stageChangedAt, urgent: false });
  }
  const rank: Record<QueueItem["kind"], number> = { late: 0, "inspection-mark": 1, call: 2, "inspection-today": 3, offer: 4, chase: 5, "inspection-soon": 6, follow: 7 };
  const g = { hot: 0, warm: 1, cold: 2 } as Record<string, number>;
  return items.sort((a, b) => rank[a.kind] - rank[b.kind] || g[a.grade] - g[b.grade] || a.when.localeCompare(b.when));
}

/** Per-agent snapshot for the sales manager. */
export async function getTeam(now: string) {
  const [reps, open, late, insp, won] = await Promise.all([
    db.select().from(agents).where(eq(agents.role, "agent")).orderBy(asc(agents.order)).all(),
    db.select({ a: leads.agentId, n: sql<number>`count(*)` }).from(deals).innerJoin(leads, eq(leads.id, deals.leadId)).where(notInArray(deals.stage, ["won", "lost"])).groupBy(leads.agentId).all(),
    db.select({ a: leads.agentId, n: sql<number>`count(*)` }).from(timers).innerJoin(leads, eq(leads.id, timers.leadId)).where(and(isNull(timers.doneAt), sql`${timers.dueAt} < ${now}`)).groupBy(leads.agentId).all(),
    db.select({ a: leads.agentId, n: sql<number>`count(*)` }).from(inspections).innerJoin(leads, eq(leads.id, inspections.leadId)).where(and(eq(inspections.status, "booked"), gte(inspections.at, now), sql`${inspections.at} < ${addDays(now, 7)}`)).groupBy(leads.agentId).all(),
    db.select({ a: leads.agentId, n: sql<number>`count(*)`, amt: sql<number>`sum(${deals.amount})` }).from(deals).innerJoin(leads, eq(leads.id, deals.leadId)).where(and(eq(deals.stage, "won"), gte(deals.closedAt, addDays(now, -30)))).groupBy(leads.agentId).all(),
  ]);
  const m = (rows: { a: string | null; n: number }[]) => Object.fromEntries(rows.map((r) => [r.a, Number(r.n)]));
  const [o, l, i] = [m(open), m(late), m(insp)];
  return reps.map((r) => ({ id: r.id, name: r.name, available: r.available, open: o[r.id] ?? 0, late: l[r.id] ?? 0, inspections: i[r.id] ?? 0, won: Number(won.find((w) => w.a === r.id)?.n ?? 0), wonAmount: Number(won.find((w) => w.a === r.id)?.amt ?? 0) }));
}

export type LeadFilters = { q?: string; grade?: string; stage?: string; agent?: string; source?: string; estate?: string };

export async function getLeads(v: Viewer, f: LeadFilters) {
  const conds = [...mine(v)];
  if (f.q) conds.push(or(like(leads.name, `%${f.q}%`), like(leads.phone, `%${f.q.replace(/\D/g, "") || f.q}%`), like(leads.email, `%${f.q}%`))!);
  if (f.grade) conds.push(eq(leads.grade, f.grade as "hot"));
  if (f.agent && v.role !== "agent") conds.push(eq(leads.agentId, f.agent));
  if (f.source) conds.push(eq(leads.source, f.source));
  if (f.estate) conds.push(eq(leads.estate, f.estate));
  const rows = await db.select({ l: leads, d: deals }).from(leads).leftJoin(deals, eq(deals.leadId, leads.id)).where(conds.length ? and(...conds) : undefined).orderBy(desc(leads.createdAt)).limit(400).all();
  return rows.filter((r) => !f.stage || r.d?.stage === f.stage);
}

export async function getLeadDetail(id: number) {
  const lead = await db.select().from(leads).where(eq(leads.id, id)).get();
  if (!lead) return null;
  const [dealRows, acts, insp, agent, sync, timer, msgs] = await Promise.all([
    db.select().from(deals).where(eq(deals.leadId, id)).orderBy(desc(deals.createdAt)).all(),
    db.select().from(activities).where(eq(activities.leadId, id)).orderBy(desc(activities.at), desc(activities.id)).all(),
    db.select().from(inspections).where(eq(inspections.leadId, id)).orderBy(desc(inspections.at)).all(),
    lead.agentId ? db.select().from(agents).where(eq(agents.id, lead.agentId)).get() : Promise.resolve(undefined),
    db.select().from(hubspotSync).where(eq(hubspotSync.leadId, id)).orderBy(desc(hubspotSync.id)).limit(1).get(),
    db.select().from(timers).where(and(eq(timers.leadId, id), isNull(timers.doneAt))).get(),
    db.select().from(schema.messages).where(eq(schema.messages.leadId, id)).orderBy(desc(schema.messages.at)).all(),
  ]);
  return { lead, deals: dealRows, activities: acts, inspections: insp, agent, sync, timer, messages: msgs };
}

export async function getPipeline(v: Viewer, now: string, estate?: string) {
  const conds = [...mine(v), or(notInArray(deals.stage, ["won", "lost"]), gte(deals.closedAt, addDays(now, -30)))!];
  if (estate) conds.push(eq(deals.estate, estate));
  return db.select({ d: deals, name: leads.name, grade: leads.grade, score: leads.score, agentId: leads.agentId }).from(deals).innerJoin(leads, eq(leads.id, deals.leadId)).where(and(...conds)).orderBy(desc(deals.stageChangedAt)).all();
}

export const agentsList = () => db.select().from(agents).orderBy(asc(agents.order)).all();
