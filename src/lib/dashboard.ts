import { and, eq, gte } from "drizzle-orm";
import { db, schema } from "@/db";
import { ESTATES } from "./estates-data";
import { LOST_REASONS, SOURCE_LABEL, STAGES } from "./options";
import { addDays, parse, workingHoursBetween } from "./time";

const ORDER = ["new", "contacted", "booked", "inspected", "offer", "won"];

/** The furthest stage a deal reached, using its timeline for deals that were later lost (FR-32). */
function reached(stage: string, notes: string[]) {
  let i = stage === "lost" ? 0 : ORDER.indexOf(stage);
  for (const n of notes) {
    if (/First call|Reached|Moved to Contacted/.test(n)) i = Math.max(i, 1);
    if (/Inspection booked/.test(n)) i = Math.max(i, 2);
    if (/Attended the inspection|Moved to Inspected/.test(n)) i = Math.max(i, 3);
    if (/Offer sent/.test(n)) i = Math.max(i, 4);
    if (/Deposit paid/.test(n)) i = Math.max(i, 5);
  }
  return i;
}
const median = (xs: number[]) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export async function getDashboard(now: string, days: number) {
  const from = addDays(now, -days);
  const prevFrom = addDays(now, -days * 2);
  const [leads, deals, acts, agents, insp] = await Promise.all([
    db.select().from(schema.leads).where(gte(schema.leads.createdAt, prevFrom)).all(),
    db.select().from(schema.deals).all(),
    db.select({ leadId: schema.activities.leadId, note: schema.activities.note }).from(schema.activities).where(eq(schema.activities.kind, "stage")).all(),
    db.select().from(schema.agents).all(),
    db.select().from(schema.inspections).where(and(gte(schema.inspections.at, from))).all(),
  ]);
  const actsBy: Record<number, string[]> = {};
  for (const a of acts) (actsBy[a.leadId] ??= []).push(a.note);
  const extra = await db.select({ leadId: schema.activities.leadId, note: schema.activities.note }).from(schema.activities).where(eq(schema.activities.kind, "call")).all();
  for (const a of extra) (actsBy[a.leadId] ??= []).push(a.note.startsWith("Reached") || a.note.startsWith("First call") ? "Reached" : "");
  const ins = await db.select({ leadId: schema.activities.leadId, note: schema.activities.note }).from(schema.activities).where(eq(schema.activities.kind, "inspection")).all();
  for (const a of ins) (actsBy[a.leadId] ??= []).push(a.note);

  const cur = leads.filter((l) => l.createdAt >= from && l.createdAt <= now);
  const prev = leads.filter((l) => l.createdAt >= prevFrom && l.createdAt < from);
  const dealOf = new Map(deals.map((d) => [d.leadId, d]));
  const rows = cur.map((l) => { const d = dealOf.get(l.id); return { l, d, r: d ? reached(d.stage, actsBy[l.id] ?? []) : 0 }; });

  const funnel = ORDER.map((k, i) => ({ key: k, label: STAGES.find((s) => s.key === k)!.label, n: rows.filter((x) => x.r >= i).length }));
  const won = rows.filter((x) => x.d?.stage === "won");
  const wonAll30 = deals.filter((d) => d.stage === "won" && (d.closedAt ?? "") >= from && (d.closedAt ?? "") <= now);
  const open = deals.filter((d) => !["won", "lost"].includes(d.stage));
  const prob = Object.fromEntries(STAGES.map((s) => [s.key, s.prob]));
  const forecastByStage = STAGES.filter((s) => !["won", "lost"].includes(s.key)).map((s) => ({ label: s.label, open: open.filter((d) => d.stage === s.key).reduce((t, d) => t + d.amount, 0), weighted: open.filter((d) => d.stage === s.key).reduce((t, d) => t + d.amount * s.prob, 0) }));
  const speeds = cur.filter((l) => l.firstCallAt).map((l) => workingHoursBetween(l.createdAt, l.firstCallAt!) * 60);

  // leads per week, by source
  const weeks: string[] = [];
  const start = parse(from);
  const wk = Math.ceil(days / 7);
  for (let i = 0; i < wk; i++) { const d = new Date(start.getTime() + i * 7 * 864e5); weeks.push(d.toISOString().slice(0, 10)); }
  const weekIdx = (s: string) => Math.min(wk - 1, Math.floor((parse(s).getTime() - start.getTime()) / (7 * 864e5)));
  const sources = ["ads", "social", "referral", "direct"];
  const bySourceWeek = sources.map((src) => ({ label: SOURCE_LABEL[src], data: weeks.map((_, i) => cur.filter((l) => l.source === src && weekIdx(l.createdAt) === i).length) }));

  const sourceTable = sources.map((src) => {
    const xs = rows.filter((x) => x.l.source === src);
    const w = xs.filter((x) => x.d?.stage === "won");
    return { source: SOURCE_LABEL[src], leads: xs.length, inspected: xs.filter((x) => x.r >= 3).length, won: w.length, conversion: xs.length ? w.length / xs.length : 0, revenue: w.reduce((t, x) => t + (x.d?.amount ?? 0), 0), hot: xs.filter((x) => x.l.grade === "hot").length };
  });
  const estateTable = ESTATES.map((e) => {
    const xs = rows.filter((x) => x.l.estate === e.slug);
    const w = xs.filter((x) => x.d?.stage === "won");
    return { estate: e.name, leads: xs.length, won: w.length, revenue: w.reduce((t, x) => t + (x.d?.amount ?? 0), 0), pipeline: open.filter((d) => d.estate === e.slug).reduce((t, d) => t + d.amount, 0) };
  });
  const lost = LOST_REASONS.map((r) => ({ reason: r, n: deals.filter((d) => d.stage === "lost" && d.lostReason === r && (d.closedAt ?? "") >= from).length }));

  const agentTable = agents.filter((a) => a.role === "agent").sort((a, b) => a.order - b.order).map((a) => {
    const xs = rows.filter((x) => x.l.agentId === a.id);
    const w = xs.filter((x) => x.d?.stage === "won");
    const sp = xs.filter((x) => x.l.firstCallAt).map((x) => workingHoursBetween(x.l.createdAt, x.l.firstCallAt!) * 60);
    const ontime = xs.filter((x) => x.l.firstCallAt).filter((x) => workingHoursBetween(x.l.createdAt, x.l.firstCallAt!) <= ({ hot: 1, warm: 4, cold: 10 } as Record<string, number>)[x.l.grade]).length;
    return { id: a.id, name: a.name, leads: xs.length, speed: median(sp), ontime: sp.length ? ontime / sp.length : 0, inspections: insp.filter((i) => xs.some((x) => x.l.id === i.leadId) && i.status === "attended").length, won: w.length, revenue: w.reduce((t, x) => t + (x.d?.amount ?? 0), 0), conversion: xs.length ? w.length / xs.length : 0 };
  });

  return {
    weeks, bySourceWeek, funnel, sourceTable, estateTable, lost, agentTable, forecastByStage,
    kpi: {
      leads: cur.length, leadsPrev: prev.length,
      conversion: cur.length ? won.length / cur.length : 0,
      speed: median(speeds),
      forecast: open.reduce((t, d) => t + d.amount * (prob[d.stage] ?? 0), 0),
      openValue: open.reduce((t, d) => t + d.amount, 0),
      wonValue: wonAll30.reduce((t, d) => t + d.amount, 0), wonCount: wonAll30.length,
      noshowRate: insp.filter((i) => i.at <= now && i.status !== "cancelled" && i.status !== "booked").length ? insp.filter((i) => i.status === "noshow").length / insp.filter((i) => i.at <= now && (i.status === "attended" || i.status === "noshow")).length : 0,
    },
  };
}
