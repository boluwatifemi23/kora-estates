import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

/* Rules the sales manager can change. Defaults match the BRD (RULE-02 to RULE-05). */
export const DEFAULTS = {
  now: "2027-01-09T09:00",
  weights: { budget: 25, timeline3m: 25, timeline6m: 15, timelineLater: 5, inspection: 20, outright: 15, plan: 8, referral: 10, adsSocial: 5, both: 5 },
  bands: { hot: 70, warm: 40 },
  limits: { hot: 1, warm: 4, cold: 10 }, // working hours; 10 = one working day
  rr_last: "",
  hubspot_portal: "",
  hubspot_last_pull: "",
  email_day: { day: "", n: 0 },
  last_run: { at: "", reminders: 0, reassigned: 0, escalated: 0, emails: 0, inspections: 0 },
};
type Key = keyof typeof DEFAULTS;

const cache = new Map<string, { at: number; v: unknown }>();

export async function getSetting<K extends Key>(key: K): Promise<(typeof DEFAULTS)[K]> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 2000) return hit.v as (typeof DEFAULTS)[K];
  const row = await db.select().from(schema.settings).where(eq(schema.settings.key, key)).get();
  let v: (typeof DEFAULTS)[K] = DEFAULTS[key];
  if (row) {
    try { v = (typeof DEFAULTS[key] === "string" ? row.value : { ...(DEFAULTS[key] as object), ...JSON.parse(row.value) }) as never; } catch {}
  }
  cache.set(key, { at: Date.now(), v });
  return v;
}

export async function setSetting(key: Key, value: unknown) {
  cache.delete(key);
  const v = typeof value === "string" ? value : JSON.stringify(value);
  await db.insert(schema.settings).values({ key, value: v }).onConflictDoUpdate({ target: schema.settings.key, set: { value: v } });
}
export const clearSettingsCache = () => cache.clear();
export const getNow = () => getSetting("now");
