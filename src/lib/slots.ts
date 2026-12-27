import { and, eq, gte, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import { addDays, parse, stamp, weekday } from "./time";

/* RULE-08: Saturdays 10:00 and 13:00, Wednesdays 11:00, up to 8 people a slot. */
export function slotTimes(from: string, weeks = 5) {
  const out: string[] = [];
  const d = parse(from.slice(0, 10) + "T00:00");
  for (let i = 0; i < weeks * 7; i++) {
    const day = stamp(d).slice(0, 10);
    const wd = weekday(day + "T00:00");
    if (wd === 6) out.push(day + "T10:00", day + "T13:00");
    if (wd === 3) out.push(day + "T11:00");
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

/** Open slots after `now` (at least 3 hours ahead), with places left. */
export async function openSlots(now: string) {
  const [slots, booked] = await Promise.all([
    db.select().from(schema.slots).where(gte(schema.slots.id, now)).all(),
    db.select().from(schema.inspections).where(and(gte(schema.inspections.at, now), ne(schema.inspections.status, "cancelled"))).all(),
  ]);
  const soon = addDays(now, 0).slice(0, 13);
  return slots
    .filter((s) => s.id > soon && parse(s.id).getTime() - parse(now).getTime() >= 3 * 3.6e6)
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((s) => {
      const taken = booked.filter((b) => b.at === s.id).reduce((n, b) => n + b.guests, 0);
      return { at: s.id, left: Math.max(0, s.capacity - taken) };
    })
    .filter((s) => s.left > 0)
    .slice(0, 9);
}
export async function slotLeft(at: string) {
  const s = await db.select().from(schema.slots).where(eq(schema.slots.id, at)).get();
  if (!s) return 0;
  const b = await db.select().from(schema.inspections).where(and(eq(schema.inspections.at, at), ne(schema.inspections.status, "cancelled"))).all();
  return s.capacity - b.reduce((n, x) => n + x.guests, 0);
}
