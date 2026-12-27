import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { AGENTS, ESTATES } from "./estates-data";
import { BUDGETS, LOST_REASONS } from "./options";
import { scoreLead } from "./scoring";
import { clearSettingsCache, DEFAULTS } from "./settings";
import { slotTimes } from "./slots";
import { addDays, addMinutes, addWorkingHours, parse, stamp } from "./time";

/* Fictional demo data: 8 weeks of enquiries up to Saturday 9 January 2027, 9:00am. */
const NOW = DEFAULTS.now;
const FIRST = ["Chuka", "Adaeze", "Tolu", "Bisi", "Emeka", "Ngozi", "Femi", "Yetunde", "Ibrahim", "Aisha", "Kelechi", "Funke", "Segun", "Chioma", "Musa", "Temitope", "Obinna", "Ronke", "Uche", "Hauwa", "Dayo", "Nkechi", "Gbenga", "Amina", "Tunde", "Ese", "Kayode", "Ifeanyi", "Lola", "Babatunde", "Zara", "Olumide", "Chinedu", "Wale", "Efe", "Bolaji", "Nneka", "Rotimi", "Sade", "Victor"];
const LAST = ["Obi", "Okafor", "Adebayo", "Balogun", "Eze", "Nwachukwu", "Ogunleye", "Bello", "Ibrahim", "Lawal", "Okonkwo", "Adeyemi", "Danjuma", "Ekwueme", "Olatunji", "Afolabi", "Umeh", "Salami", "Oyelaran", "Abubakar", "Etim", "Onyeka", "Fashola", "Akinola"];
const DIASPORA = ["+44", "+1", "+353", "+971"];

function mulberry(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export async function seedDemo() {
  const rand = mulberry(2027);
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rand() * a.length)];
  const weighted = <T,>(items: [T, number][]) => { let r = rand() * items.reduce((s, [, w]) => s + w, 0); for (const [v, w] of items) { if ((r -= w) <= 0) return v; } return items[0][0]; };
  const { estates, agents, leads, deals, activities, timers, enrolments, messages, slots, inspections, hubspotSync, settings, auditLog } = schema;

  for (const t of [auditLog, hubspotSync, inspections, slots, messages, enrolments, timers, activities, deals, leads, agents, estates, settings]) await db.delete(t);
  clearSettingsCache();

  await db.insert(estates).values(ESTATES.map((e, i) => ({ slug: e.slug, name: e.name, area: e.area, kind: e.kind, tagline: e.tagline, blurb: e.blurb, fromPrice: Math.min(...e.units.map((u) => u.price)), units: JSON.stringify(e.units), features: JSON.stringify(e.features), distances: JSON.stringify(e.distances), status: e.status, order: i })));
  await db.insert(agents).values(AGENTS.map((a, i) => ({ ...a, available: true, order: i })));
  await db.insert(settings).values(Object.entries(DEFAULTS).map(([key, v]) => ({ key, value: typeof v === "string" ? v : JSON.stringify(v) })));
  const allSlots = [...slotTimes("2026-11-07", 14)];
  await db.insert(slots).values([...new Set(allSlots)].map((id) => ({ id, capacity: 8 })));

  const reps = AGENTS.filter((a) => a.role === "agent");
  const start = parse("2026-11-12T08:00");
  const end = parse(NOW);
  const leadRows: (typeof leads.$inferInsert)[] = [];
  const plan: { stage: string; created: string; agent: string; estate: string; amount: number; payment: string; lost?: string; inspection?: string }[] = [];
  const usedNames = new Set<string>(["Femi Lawal", "Hauwa Danjuma", "Adaeze Okonkwo", "Chuka Ekwueme", "Ronke Salami"]);
  let rr = 0;

  for (let d = new Date(start); d < end; d.setUTCDate(d.getUTCDate() + 1)) {
    const day = stamp(d).slice(0, 10);
    const daysAgo = (end.getTime() - d.getTime()) / 864e5;
    const weekend = d.getUTCDay() === 0;
    const count = Math.max(0, Math.round((weekend ? 1 : 2.6) + rand() * 1.8 + (daysAgo < 21 ? 0.7 : 0)));
    for (let k = 0; k < count; k++) {
      const hour = 7 + Math.floor(rand() * 14);
      const created = `${day}T${String(hour).padStart(2, "0")}:${String(Math.floor(rand() * 60)).padStart(2, "0")}`;
      if (created >= NOW) continue;
      let name = `${pick(FIRST)} ${pick(LAST)}`;
      while (usedNames.has(name)) name = `${pick(FIRST)} ${pick(LAST)}`;
      usedNames.add(name);
      const estate = weighted([["kora-gardens", 38], ["kora-bay", 28], ["kora-heights", 18], ["kora-court", 16]] as [string, number][]);
      const e = ESTATES.find((x) => x.slug === estate)!;
      const unit = pick(e.units);
      const source = weighted([["ads", 44], ["social", 21], ["referral", 15], ["direct", 20]] as [string, number][]);
      const timeline = weighted([["3m", 34], ["6m", 38], ["later", 28]] as [string, number][]);
      const payment = weighted([["outright", 28], ["plan", 52], ["unsure", 20]] as [string, number][]);
      const fits = rand() < 0.68;
      const band = BUDGETS.find((b) => (fits ? b.max >= unit.price && b.min <= unit.price : b.max < unit.price)) ?? BUDGETS[0];
      const wantsInspection = rand() < 0.42;
      const diaspora = rand() < 0.18;
      const phone = diaspora ? `${pick(DIASPORA)}7${Math.floor(100000000 + rand() * 899999999)}` : `+23480${Math.floor(10000000 + rand() * 89999999)}`;
      const email = rand() < 0.86 ? `${name.toLowerCase().replace(" ", ".")}@example.com` : null;
      const s = scoreLead({ budget: band.key, price: unit.price, timeline, payment, wantsInspection, source, email, phone });
      const agent = reps[rr++ % reps.length].id;
      // how far the deal has gone depends on age and grade
      const age = (end.getTime() - parse(created).getTime()) / 864e5;
      const g = s.grade === "hot" ? 1 : s.grade === "warm" ? 0.62 : 0.3;
      let stage = "new";
      if (age > 0.4) stage = "contacted";
      if (stage === "contacted" && age > 2 && rand() < 0.7 * g + (wantsInspection ? 0.25 : 0)) stage = "booked";
      if (stage === "booked" && age > 7 && rand() < 0.78) stage = "inspected";
      if (stage === "inspected" && age > 10 && rand() < 0.68 * g + 0.15) stage = "offer";
      if (stage === "offer" && age > 16 && rand() < 0.55 * g + 0.12) stage = "won";
      let lost: string | undefined;
      if (stage !== "won" && age > 9 && rand() < (stage === "new" || stage === "contacted" ? 0.42 : 0.2) * (1.2 - g)) { lost = pick(LOST_REASONS); }
      const utm = source === "ads" ? { utm_source: pick(["facebook", "instagram", "google"]), utm_campaign: pick(["jan-land-sale", "heights-launch", "bay-early-price"]) } : {};
      leadRows.push({ name, email, phone, estate, unit: unit.id, budget: band.key, timeline, payment, wantsInspection, message: "", source, utm: JSON.stringify(utm), score: s.score, scoreParts: JSON.stringify(s.parts), grade: s.grade, agentId: agent, origin: "demo", createdAt: created, updatedAt: created, firstCallAt: stage !== "new" ? addWorkingHours(created, rand() * (s.grade === "hot" ? 1.4 : 5)) : null });
      plan.push({ stage: lost ? "lost" : stage, created, agent, estate, amount: unit.price, payment, lost, inspection: undefined });
    }
  }

  // today's fresh enquiries, for the queue: a few overdue, a few just in
  // minutes before the demo clock: Femi (hot) and Hauwa (warm) came in on Friday afternoon, so their first calls are already late
  const fresh: [string, string, string, string, string, string, number][] = [
    ["Femi Lawal", "kora-gardens", "450", "20-40", "3m", "outright", -(15 * 60 + 30)],
    ["Hauwa Danjuma", "kora-bay", "300", "10-20", "3m", "plan", -(18 * 60 + 30)],
    ["Adaeze Okonkwo", "kora-heights", "4t", "80+", "3m", "outright", -40],
    ["Chuka Ekwueme", "kora-court", "3b", "40-80", "6m", "plan", -25],
    ["Ronke Salami", "kora-gardens", "300", "10-20", "later", "unsure", -10],
  ];
  for (const [name, estate, unitId, budget, timeline, payment, mins] of fresh) {
    const e = ESTATES.find((x) => x.slug === estate)!;
    const unit = e.units.find((u) => u.id === unitId)!;
    const created = addMinutes(NOW, mins);
    const phone = `+23481${Math.floor(10000000 + rand() * 89999999)}`;
    const email = `${name.toLowerCase().replace(" ", ".")}@example.com`;
    const source = pick(["ads", "social", "referral"]);
    const s = scoreLead({ budget, price: unit.price, timeline, payment, wantsInspection: false, source, email, phone });
    leadRows.push({ name, email, phone, estate, unit: unitId, budget, timeline, payment, wantsInspection: false, message: "", source, utm: "{}", score: s.score, scoreParts: JSON.stringify(s.parts), grade: s.grade, agentId: reps[rr++ % reps.length].id, origin: "demo", createdAt: created, updatedAt: created, firstCallAt: null });
    plan.push({ stage: "new", created, agent: "", estate, amount: unit.price, payment });
  }

  const inserted = await db.insert(leads).values(leadRows).returning({ id: leads.id, createdAt: leads.createdAt, grade: leads.grade, agentId: leads.agentId, name: leads.name, firstCallAt: leads.firstCallAt });
  const dealRows: (typeof deals.$inferInsert)[] = [];
  const acts: (typeof activities.$inferInsert)[] = [];
  const timerRows: (typeof timers.$inferInsert)[] = [];
  const insp: { leadIdx: number; at: string; status: "booked" | "attended" | "noshow" }[] = [];
  const agentName = Object.fromEntries(AGENTS.map((a) => [a.id, a.name]));
  const limits = DEFAULTS.limits;
  const satSlots = allSlots;
  const load: Record<string, number> = {};

  inserted.forEach((l, i) => {
    const p = plan[i];
    const est = ESTATES.find((x) => x.slug === p.estate)!.name;
    const order = ["new", "contacted", "booked", "inspected", "offer", "won"];
    const reached = p.stage === "lost" ? order[Math.min(order.length - 2, 1 + Math.floor(rand() * 3))] : p.stage;
    let t = l.createdAt;
    acts.push({ leadId: l.id, kind: "enquiry", by: l.name, note: `Enquired about ${est}`, at: t });
    acts.push({ leadId: l.id, kind: "assign", by: "System", note: `Assigned to ${agentName[l.agentId!]}`, at: t });
    const idx = order.indexOf(reached);
    let inspAt: string | undefined;
    if (idx >= 1) { t = l.firstCallAt ?? addWorkingHours(t, 2); acts.push({ leadId: l.id, kind: "call", by: agentName[l.agentId!], note: "First call: interested, sent brochure on WhatsApp", at: t }); }
    if (idx >= 2) {
      const upcoming = satSlots.filter((s) => s > NOW && (load[s] ?? 0) < 5).slice(0, 8);
      inspAt = idx === 2 && rand() < 0.75 && upcoming.length ? pick(upcoming) : (satSlots.find((s) => s > addDays(t, 1)) ?? addDays(t, 4));
      if (inspAt > NOW) load[inspAt] = (load[inspAt] ?? 0) + 1;
      acts.push({ leadId: l.id, kind: "inspection", by: agentName[l.agentId!], note: `Inspection booked for ${inspAt.replace("T", " at ")}`, at: addMinutes(t, 30) });
      t = addMinutes(t, 30);
    }
    if (idx >= 3 && inspAt && inspAt < NOW) { acts.push({ leadId: l.id, kind: "stage", by: agentName[l.agentId!], note: "Attended the inspection", at: addMinutes(inspAt, 90) }); t = addMinutes(inspAt, 90); insp.push({ leadIdx: i, at: inspAt, status: "attended" }); }
    else if (idx === 2 && inspAt) insp.push({ leadIdx: i, at: inspAt, status: inspAt < NOW ? "noshow" : "booked" });
    if (idx >= 4) { t = addWorkingHours(t, 8); acts.push({ leadId: l.id, kind: "stage", by: agentName[l.agentId!], note: "Offer sent with payment plan", at: t }); }
    if (idx >= 5) { t = addDays(t, 3 + Math.floor(rand() * 5)); acts.push({ leadId: l.id, kind: "stage", by: agentName[l.agentId!], note: "Deposit paid", at: t }); }
    if (p.stage === "lost") { t = addDays(t, 2 + Math.floor(rand() * 4)); acts.push({ leadId: l.id, kind: "stage", by: agentName[l.agentId!], note: `Closed as lost: ${p.lost}`, at: t }); }
    if (t > NOW) t = addMinutes(NOW, -30);
    let stage = p.stage;
    if (stage === "booked" && inspAt && inspAt < NOW) stage = "contacted"; // a past no-show goes back to Contacted
    dealRows.push({ leadId: l.id, estate: p.estate, stage: stage as "new", amount: p.amount, plan: p.payment === "outright" ? "outright" : "12m", lostReason: p.lost ?? null, stageChangedAt: t, createdAt: l.createdAt, closedAt: stage === "won" || stage === "lost" ? t : null });
    if (stage === "new") timerRows.push({ leadId: l.id, rule: "first-call", dueAt: addWorkingHours(l.createdAt, limits[l.grade as "hot"]) });
  });

  const dealIds = await db.insert(deals).values(dealRows).returning({ id: deals.id, leadId: deals.leadId, estate: deals.estate });
  for (let i = 0; i < acts.length; i += 400) await db.insert(activities).values(acts.slice(i, i + 400));
  if (timerRows.length) await db.insert(timers).values(timerRows);
  if (insp.length) await db.insert(inspections).values(insp.map((x) => ({ leadId: inserted[x.leadIdx].id, dealId: dealIds[x.leadIdx].id, estate: dealIds[x.leadIdx].estate, at: x.at, guests: x.at > NOW ? 1 : 1 + Math.floor(rand() * 2), status: dealRows[x.leadIdx].stage === "lost" && x.status === "booked" ? ("cancelled" as const) : x.status })));
  // welcome emails for the last two weeks of enquiries, then run the engine up to the demo clock
  const recent = inserted.filter((l) => l.createdAt >= addDays(NOW, -14));
  if (recent.length) await db.insert(enrolments).values(recent.map((l) => ({ leadId: l.id, sequence: l.grade, step: 0, nextAt: l.createdAt })));
  // reminders for inspections still to come
  const upcoming = await db.select().from(inspections).all();
  const remind = upcoming.filter((i) => i.status === "booked" && i.at > NOW).flatMap((i) => [
    { leadId: i.leadId, rule: `insp-eve:${i.id}`, dueAt: addDays(i.at, -1).slice(0, 10) + "T16:00" },
    { leadId: i.leadId, rule: `insp-morning:${i.id}`, dueAt: i.at.slice(0, 10) + "T07:00" },
  ]).filter((t) => t.dueAt > NOW);
  if (remind.length) await db.insert(timers).values(remind);
  const { runDue } = await import("./automation");
  await runDue(NOW);
  // leads already called don't get follow-ups; only the welcome went out
  const called = new Set(inserted.filter((l) => l.firstCallAt).map((l) => l.id));
  for (const e of await db.select().from(enrolments).all()) if (called.has(e.leadId) && !e.stoppedReason) await db.update(enrolments).set({ stoppedReason: "Agent reached them", nextAt: null }).where(eq(enrolments.id, e.id));
  await db.delete(hubspotSync);
  return { leads: inserted.length, deals: dealIds.length, won: dealRows.filter((d) => d.stage === "won").length, now: NOW };
}
