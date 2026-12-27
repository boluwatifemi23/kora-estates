import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { DEFAULTS } from "./defaults";

/* Rules the sales manager can change. Defaults match the BRD (RULE-02 to RULE-05). */
export { DEFAULTS };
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
