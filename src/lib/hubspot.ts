import { and, eq, inArray, isNotNull, lte, or, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { getNow, getSetting, setSetting } from "./settings";
import { STAGES, type Stage } from "./options";
import { ESTATES } from "./estates-data";

/* HubSpot free plan: 1,000 contacts, 2 users, 1 deal pipeline, 10 custom properties, no workflows.
   So our app runs the rules and writes the results here. Agents are a text property, not HubSpot users. */

const BASE = process.env.HUBSPOT_BASE ?? "https://api.hubapi.com";
export const hasToken = () => !!process.env.HUBSPOT_TOKEN;

/** Our pipeline stages mapped onto HubSpot's default deal pipeline stage IDs. */
export const STAGE_ID: Record<Stage, string> = {
  new: "appointmentscheduled", contacted: "qualifiedtobuy", booked: "presentationscheduled",
  inspected: "decisionmakerboughtin", offer: "contractsent", won: "closedwon", lost: "closedlost",
};
const FROM_STAGE_ID = Object.fromEntries(Object.entries(STAGE_ID).map(([k, v]) => [v, k])) as Record<string, Stage>;

export const PROPERTIES = [
  { object: "contacts", name: "kora_score", label: "Kora score", type: "number", fieldType: "number" },
  { object: "contacts", name: "kora_grade", label: "Kora grade", type: "enumeration", fieldType: "select", options: ["hot", "warm", "cold"] },
  { object: "contacts", name: "kora_agent", label: "Kora agent", type: "string", fieldType: "text" },
  { object: "contacts", name: "kora_estate", label: "Kora estate", type: "enumeration", fieldType: "select", options: ESTATES.map((e) => e.slug) },
  { object: "contacts", name: "kora_source", label: "Kora source", type: "enumeration", fieldType: "select", options: ["ads", "social", "referral", "direct"] },
  { object: "contacts", name: "kora_origin", label: "Kora origin", type: "enumeration", fieldType: "select", options: ["demo", "live"] },
  { object: "deals", name: "kora_payment_plan", label: "Kora payment plan", type: "enumeration", fieldType: "select", options: ["outright", "6m", "12m"] },
  { object: "deals", name: "kora_inspection_at", label: "Kora inspection", type: "datetime", fieldType: "date" },
] as const;

type Call = { method: string; path: string; status: number; ms: number };
export class HubSpotError extends Error {
  constructor(public status: number, message: string, public retryAfter?: number) { super(message); }
}

/** One HubSpot API call. Every call is timed and recorded on the sync row that made it. */
export async function hubspot<T = Record<string, unknown>>(method: string, path: string, body?: unknown, calls?: Call[]): Promise<T> {
  const t = performance.now();
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { Authorization: `Bearer ${process.env.HUBSPOT_TOKEN}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
  } catch (e) {
    calls?.push({ method, path, status: 0, ms: Math.round(performance.now() - t) });
    throw new HubSpotError(0, `Couldn't reach HubSpot (${(e as Error).message})`);
  }
  const ms = Math.round(performance.now() - t);
  calls?.push({ method, path, status: res.status, ms });
  const text = await res.text();
  const json = text ? (() => { try { return JSON.parse(text); } catch { return { message: text.slice(0, 200) }; } })() : {};
  if (!res.ok) {
    const msg = res.status === 401 ? "HubSpot rejected the token. Check HUBSPOT_TOKEN." : res.status === 403 ? `The token is missing a permission (${json.message ?? "forbidden"}).` : (json.message ?? `HTTP ${res.status}`);
    throw new HubSpotError(res.status, msg, Number(res.headers.get("retry-after")) || undefined);
  }
  return json as T;
}

/* ---------- Queue ---------- */

export type Op = "upsert_lead" | "update_contact" | "update_deal";

export async function enqueue(op: Op, leadId: number, payload: Record<string, unknown> = {}) {
  const now = await getNow();
  // collapse repeated updates for the same lead that haven't been sent yet
  const waiting = await db.select().from(schema.hubspotSync).where(and(eq(schema.hubspotSync.leadId, leadId), eq(schema.hubspotSync.status, "queued"))).all();
  if (waiting.some((w) => w.op === "upsert_lead" || w.op === op)) return;
  await db.insert(schema.hubspotSync).values({ op, leadId, payload: JSON.stringify(payload), status: hasToken() ? "queued" : "skipped", error: hasToken() ? null : "No HUBSPOT_TOKEN set, so nothing was sent.", at: now });
}

const lagosToIso = (s: string) => new Date(new Date(s + ":00Z").getTime() - 3.6e6).toISOString(); // Lagos is UTC+1
const realNow = () => new Date().toISOString();

async function contactProps(leadId: number) {
  const l = (await db.select().from(schema.leads).where(eq(schema.leads.id, leadId)).get())!;
  const agent = l.agentId ? await db.select().from(schema.agents).where(eq(schema.agents.id, l.agentId)).get() : undefined;
  const [firstname, ...rest] = l.name.split(" ");
  return {
    lead: l,
    props: {
      firstname, lastname: rest.join(" "), phone: l.phone, ...(l.email ? { email: l.email } : {}),
      kora_score: String(l.score), kora_grade: l.grade, kora_agent: agent?.name ?? "", kora_estate: l.estate, kora_source: l.source, kora_origin: l.origin,
    },
  };
}

async function dealProps(d: typeof schema.deals.$inferSelect, leadName: string) {
  const insp = await db.select().from(schema.inspections).where(and(eq(schema.inspections.dealId, d.id), eq(schema.inspections.status, "booked"))).get();
  const estate = ESTATES.find((e) => e.slug === d.estate)?.name ?? d.estate;
  const close = d.closedAt ?? new Date(new Date(d.createdAt + ":00Z").getTime() + 30 * 864e5).toISOString().slice(0, 16);
  return {
    dealname: `${leadName} – ${estate}`, amount: String(d.amount), pipeline: "default", dealstage: STAGE_ID[d.stage as Stage],
    closedate: lagosToIso(close), kora_payment_plan: d.plan, ...(insp ? { kora_inspection_at: lagosToIso(insp.at) } : {}),
    ...(d.stage === "lost" && d.lostReason ? { closed_lost_reason: d.lostReason } : {}),
  };
}

async function findContact(email: string | null, phone: string, calls: Call[]) {
  for (const [prop, value] of [["email", email], ["phone", phone]] as const) {
    if (!value) continue;
    const r = await hubspot<{ results: { id: string }[] }>("POST", "/crm/v3/objects/contacts/search", { filterGroups: [{ filters: [{ propertyName: prop, operator: "EQ", value }] }], properties: ["email"], limit: 1 }, calls);
    if (r.results?.[0]) return r.results[0].id;
  }
  return null;
}

/** Sends one queued operation. Returns the HubSpot contact ID. */
async function run(row: typeof schema.hubspotSync.$inferSelect, calls: Call[]) {
  const { lead, props } = await contactProps(row.leadId!);
  let contactId = lead.hubspotContactId;
  if (row.op === "upsert_lead" || !contactId) {
    contactId = contactId ?? (await findContact(lead.email, lead.phone, calls));
    if (contactId) await hubspot("PATCH", `/crm/v3/objects/contacts/${contactId}`, { properties: props }, calls);
    else contactId = (await hubspot<{ id: string }>("POST", "/crm/v3/objects/contacts", { properties: props }, calls)).id;
    await db.update(schema.leads).set({ hubspotContactId: contactId }).where(eq(schema.leads.id, lead.id));
  } else if (row.op === "update_contact") {
    await hubspot("PATCH", `/crm/v3/objects/contacts/${contactId}`, { properties: props }, calls);
  }
  if (row.op === "upsert_lead" || row.op === "update_deal") {
    const deals = await db.select().from(schema.deals).where(eq(schema.deals.leadId, lead.id)).all();
    for (const d of deals) {
      const p = await dealProps(d, lead.name);
      if (d.hubspotDealId) await hubspot("PATCH", `/crm/v3/objects/deals/${d.hubspotDealId}`, { properties: p }, calls);
      else {
        const created = await hubspot<{ id: string }>("POST", "/crm/v3/objects/deals", { properties: p, associations: [{ to: { id: contactId }, types: [{ associationCategory: "HUBSPOT_DEFINED", associationTypeId: 3 }] }] }, calls);
        await db.update(schema.deals).set({ hubspotDealId: created.id }).where(eq(schema.deals.id, d.id));
      }
    }
  }
  return contactId;
}

const BACKOFF_MIN = [1, 5, 30];

/** Sends due operations, about 8 a second (HubSpot allows 100 per 10 seconds). */
export async function processQueue(max = 20) {
  if (!hasToken()) return { sent: 0, failed: 0 };
  const due = await db.select().from(schema.hubspotSync)
    .where(and(eq(schema.hubspotSync.status, "queued"), or(isNull(schema.hubspotSync.nextTry), lte(schema.hubspotSync.nextTry, realNow())))).limit(max).all();
  let sent = 0, failed = 0;
  for (const row of due) {
    const claimed = await db.update(schema.hubspotSync).set({ status: "sending" }).where(and(eq(schema.hubspotSync.id, row.id), eq(schema.hubspotSync.status, "queued"))).returning().get();
    if (!claimed) continue;
    const calls: Call[] = [];
    const t = performance.now();
    try {
      const id = await run(row, calls);
      await db.update(schema.hubspotSync).set({ status: "ok", attempts: row.attempts + 1, httpStatus: calls.at(-1)?.status ?? 200, hubspotId: id, ms: Math.round(performance.now() - t), payload: JSON.stringify({ calls }), error: null }).where(eq(schema.hubspotSync.id, row.id));
      sent++;
    } catch (e) {
      const err = e as HubSpotError;
      const attempts = row.attempts + 1;
      const retryable = err.status === 0 || err.status === 429 || err.status >= 500;
      const giveUp = !retryable || attempts > BACKOFF_MIN.length;
      const wait = err.status === 429 ? (err.retryAfter ?? 10) * 1000 : (BACKOFF_MIN[attempts - 1] ?? 30) * 60000;
      await db.update(schema.hubspotSync).set({ status: giveUp ? "failed" : "queued", attempts, httpStatus: err.status || null, nextTry: giveUp ? null : new Date(Date.now() + wait).toISOString(), ms: Math.round(performance.now() - t), payload: JSON.stringify({ calls }), error: err.message }).where(eq(schema.hubspotSync.id, row.id));
      if (giveUp) failed++;
      if (err.status === 401) break; // a bad token fails everything; stop early
    }
    await new Promise((r) => setTimeout(r, 120));
  }
  return { sent, failed };
}

/** Puts failed and skipped rows back in the queue (e.g. after adding the token). */
export async function retryAll() {
  await db.update(schema.hubspotSync).set({ status: hasToken() ? "queued" : "skipped", attempts: 0, nextTry: null, error: hasToken() ? null : "No HUBSPOT_TOKEN set, so nothing was sent." }).where(inArray(schema.hubspotSync.status, ["failed", "skipped"]));
}

/** Reads deals changed directly in HubSpot and applies their stage to ours (FR-12). */
export async function pullChanges() {
  if (!hasToken()) return { changed: 0 };
  const ours = await db.select().from(schema.deals).where(isNotNull(schema.deals.hubspotDealId)).all();
  if (!ours.length) return { changed: 0 };
  const now = await getNow();
  let changed = 0;
  for (let i = 0; i < ours.length; i += 100) {
    const chunk = ours.slice(i, i + 100);
    const r = await hubspot<{ results: { id: string; properties: { dealstage: string } }[] }>("POST", "/crm/v3/objects/deals/batch/read", { properties: ["dealstage"], inputs: chunk.map((d) => ({ id: d.hubspotDealId })) });
    for (const h of r.results ?? []) {
      const d = chunk.find((x) => x.hubspotDealId === h.id);
      const stage = FROM_STAGE_ID[h.properties.dealstage];
      if (d && stage && stage !== d.stage) {
        await db.update(schema.deals).set({ stage, stageChangedAt: now, closedAt: stage === "won" || stage === "lost" ? now : null }).where(eq(schema.deals.id, d.id));
        await db.insert(schema.activities).values({ leadId: d.leadId, kind: "stage", by: "HubSpot", note: `Stage changed in HubSpot to ${STAGES.find((s) => s.key === stage)?.label}`, at: now });
        changed++;
      }
    }
  }
  await setSetting("hubspot_last_pull", new Date().toISOString());
  return { changed };
}

/** Removes everything this app created in HubSpot: our deals, then contacts tagged with kora_origin (BR-32). */
export async function removeKoraRecords() {
  if (!hasToken()) return { contacts: 0, deals: 0 };
  const deals = await db.select().from(schema.deals).where(isNotNull(schema.deals.hubspotDealId)).all();
  for (let i = 0; i < deals.length; i += 100) {
    await hubspot("POST", "/crm/v3/objects/deals/batch/archive", { inputs: deals.slice(i, i + 100).map((d) => ({ id: d.hubspotDealId })) });
  }
  let contacts = 0;
  for (let guard = 0; guard < 20; guard++) {
    const r = await hubspot<{ results: { id: string }[] }>("POST", "/crm/v3/objects/contacts/search", { filterGroups: [{ filters: [{ propertyName: "kora_origin", operator: "IN", values: ["demo", "live"] }] }], properties: ["kora_origin"], limit: 100 });
    if (!r.results?.length) break;
    await hubspot("POST", "/crm/v3/objects/contacts/batch/archive", { inputs: r.results.map((c) => ({ id: c.id })) });
    contacts += r.results.length;
    if (r.results.length < 100) break;
  }
  await db.update(schema.leads).set({ hubspotContactId: null });
  await db.update(schema.deals).set({ hubspotDealId: null });
  return { contacts, deals: deals.length };
}

/** HubSpot account ID, for "open in HubSpot" links. */
export async function portalId() {
  const cached = await getSetting("hubspot_portal");
  if (cached) return cached;
  if (!hasToken()) return "";
  try {
    const r = await hubspot<{ portalId: number }>("GET", "/account-info/v3/details");
    await setSetting("hubspot_portal", String(r.portalId));
    return String(r.portalId);
  } catch { return ""; }
}
