"use server";
import { revalidatePath } from "next/cache";
import { eq, notInArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { getNow, getSetting, setSetting, DEFAULTS } from "./settings";
import { scoreLead } from "./scoring";
import { unitPrice } from "./leads";
import { TEMPLATES } from "./email";
import { getViewer } from "./viewer";

type R = { ok: boolean; message: string };

async function manager() {
  const v = await getViewer();
  if (v.role !== "manager") throw new Error("Only the sales manager can change settings.");
  return { v, now: await getNow() };
}
async function audit(actor: string, area: string, action: string, detail: string, at: string) {
  await db.insert(schema.auditLog).values({ actor, area, action, detail, at });
}
const wrap = async (fn: () => Promise<R>): Promise<R> => { try { const r = await fn(); revalidatePath("/console", "layout"); return r; } catch (e) { return { ok: false, message: (e as Error).message }; } };

export async function saveLimits(l: { hot: number; warm: number; cold: number }) {
  return wrap(async () => {
    const { v, now } = await manager();
    if (Object.values(l).some((n) => !(n >= 0.5 && n <= 30))) return { ok: false, message: "Use between half an hour and 30 working hours." };
    const old = await getSetting("limits");
    await setSetting("limits", l);
    await audit(v.name, "Rules", "Changed first-call time limits", `Hot ${old.hot}h → ${l.hot}h, Warm ${old.warm}h → ${l.warm}h, Cold ${old.cold}h → ${l.cold}h`, now);
    return { ok: true, message: "Saved. New enquiries use these limits." };
  });
}

export async function saveScoring(w: typeof DEFAULTS.weights, bands: { hot: number; warm: number }, rescore: boolean) {
  return wrap(async () => {
    const { v, now } = await manager();
    if (Object.values(w).some((n) => !(n >= 0 && n <= 50))) return { ok: false, message: "Each weight must be between 0 and 50." };
    if (!(bands.hot > bands.warm && bands.warm >= 1 && bands.hot <= 100)) return { ok: false, message: "Hot must be higher than Warm, between 1 and 100." };
    await setSetting("weights", w);
    await setSetting("bands", bands);
    let changed = 0;
    if (rescore) {
      const open = await db.select({ l: schema.leads }).from(schema.leads).innerJoin(schema.deals, eq(schema.deals.leadId, schema.leads.id)).where(notInArray(schema.deals.stage, ["won", "lost"])).all();
      for (const { l } of open) {
        const s = scoreLead({ budget: l.budget, price: unitPrice(l.estate, l.unit), timeline: l.timeline, payment: l.payment, wantsInspection: l.wantsInspection, source: l.source, email: l.email, phone: l.phone }, w, bands);
        if (s.score !== l.score || s.grade !== l.grade) { await db.update(schema.leads).set({ score: s.score, scoreParts: JSON.stringify(s.parts), grade: s.grade }).where(eq(schema.leads.id, l.id)); changed++; }
      }
    }
    await audit(v.name, "Rules", "Changed lead scoring", `Hot from ${bands.hot}, Warm from ${bands.warm}${rescore ? `; rescored open leads (${changed} changed)` : ""}`, now);
    return { ok: true, message: rescore ? `Saved. ${changed} open leads got a new score.` : "Saved. New enquiries use this scoring." };
  });
}

export async function setAvailable(agentId: string, available: boolean) {
  return wrap(async () => {
    const { v, now } = await manager();
    const a = await db.select().from(schema.agents).where(eq(schema.agents.id, agentId)).get();
    if (!a || a.role !== "agent") return { ok: false, message: "Unknown agent." };
    const others = await db.select().from(schema.agents).where(eq(schema.agents.role, "agent")).all();
    if (!available && others.filter((x) => x.available && x.id !== agentId).length === 0) return { ok: false, message: "At least one agent must stay available." };
    await db.update(schema.agents).set({ available }).where(eq(schema.agents.id, agentId));
    await audit(v.name, "Team", available ? "Marked an agent available" : "Marked an agent away", `${a.name}${available ? " gets new leads again" : " gets no new leads until back"}`, now);
    return { ok: true, message: `${a.name.split(" ")[0]} is ${available ? "back in" : "out of"} the rotation.` };
  });
}

export async function saveTemplate(key: string, subject: string, body: string) {
  return wrap(async () => {
    const { v, now } = await manager();
    if (!TEMPLATES[key]) return { ok: false, message: "Unknown template." };
    if (subject.trim().length < 3 || body.trim().length < 10) return { ok: false, message: "Add a subject and some text." };
    const t = await getSetting("templates");
    await setSetting("templates", { ...t, [key]: { subject: subject.trim().slice(0, 140), body: body.trim().slice(0, 2000) } });
    await audit(v.name, "Templates", "Edited an email", `"${key}" subject: ${subject.trim().slice(0, 80)}`, now);
    return { ok: true, message: "Saved. The next emails use your wording." };
  });
}

export async function resetTemplate(key: string) {
  return wrap(async () => {
    const { v, now } = await manager();
    const t = { ...(await getSetting("templates")) };
    delete t[key];
    await setSetting("templates", t);
    await audit(v.name, "Templates", "Reset an email to the original", key, now);
    return { ok: true, message: "Back to the original wording." };
  });
}
