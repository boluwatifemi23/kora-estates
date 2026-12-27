"use server";
import { revalidatePath } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { enqueue, hasToken, processQueue, pullChanges, removeKoraRecords, retryAll } from "./hubspot";

type R = { ok: boolean; message: string };
const fail = (e: unknown): R => ({ ok: false, message: (e as Error).message });

export async function syncNow(): Promise<R> {
  if (!hasToken()) return { ok: false, message: "Add HUBSPOT_TOKEN to .env.local and restart the app first." };
  try {
    const a = await processQueue(60);
    const b = await pullChanges();
    revalidatePath("/console", "layout");
    return { ok: true, message: `Sent ${a.sent}${a.failed ? `, ${a.failed} failed` : ""}. ${b.changed} stage ${b.changed === 1 ? "change" : "changes"} read back from HubSpot.` };
  } catch (e) { return fail(e); }
}

export async function retryFailed(): Promise<R> {
  await retryAll();
  const a = await processQueue(60).catch(() => ({ sent: 0, failed: 0 }));
  revalidatePath("/console", "layout");
  return { ok: true, message: hasToken() ? `Retried: ${a.sent} sent${a.failed ? `, ${a.failed} still failing` : ""}.` : "Put back in the queue. They will send once the token is added." };
}

/** Sends the 25 newest demo enquiries, so HubSpot has realistic records to look at. */
export async function pushDemoSample(): Promise<R> {
  if (!hasToken()) return { ok: false, message: "Add HUBSPOT_TOKEN to .env.local and restart the app first." };
  const rows = await db.select({ id: schema.leads.id }).from(schema.leads).where(eq(schema.leads.origin, "demo")).orderBy(desc(schema.leads.createdAt)).limit(25).all();
  for (const r of rows) await enqueue("upsert_lead", r.id);
  try {
    const a = await processQueue(30);
    revalidatePath("/console", "layout");
    return { ok: true, message: `${a.sent} demo buyers sent to HubSpot as contacts with deals${a.failed ? `, ${a.failed} failed` : ""}.` };
  } catch (e) { return fail(e); }
}

export async function clearHubSpot(): Promise<R> {
  if (!hasToken()) return { ok: false, message: "No token, so there is nothing in HubSpot to remove." };
  try {
    const r = await removeKoraRecords();
    revalidatePath("/console", "layout");
    return { ok: true, message: `Removed ${r.contacts} contacts and ${r.deals} deals created by Kora.` };
  } catch (e) { return fail(e); }
}
