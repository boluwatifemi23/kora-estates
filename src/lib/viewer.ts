import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

import { PERSONAS, type Role } from "./personas";
export { PERSONAS, type Role };
export type Viewer = { id: string; name: string; role: Role };

export async function getViewer(): Promise<Viewer> {
  const id = (await cookies()).get("kora_as")?.value ?? "zainab";
  const a = (await db.select().from(schema.agents).where(eq(schema.agents.id, id)).get()) ?? (await db.select().from(schema.agents).where(eq(schema.agents.id, "zainab")).get())!;
  return { id: a.id, name: a.name, role: a.role as Role };
}
export const canAct = (v: Viewer) => v.role !== "marketing";
export const canSeeLead = (v: Viewer, agentId: string | null) => v.role !== "agent" || agentId === v.id;
