import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Unit } from "./estates-data";

export type Estate = Omit<typeof schema.estates.$inferSelect, "units" | "features" | "distances"> & { units: Unit[]; features: string[]; distances: [string, number][] };

const parse = (e: typeof schema.estates.$inferSelect): Estate => ({ ...e, units: JSON.parse(e.units), features: JSON.parse(e.features), distances: JSON.parse(e.distances) });

export async function getEstates() {
  return (await db.select().from(schema.estates).orderBy(asc(schema.estates.order)).all()).map(parse);
}
export async function getEstate(slug: string) {
  const e = await db.select().from(schema.estates).where(eq(schema.estates.slug, slug)).get();
  return e ? parse(e) : null;
}
