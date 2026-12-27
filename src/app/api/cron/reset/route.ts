import { revalidatePath } from "next/cache";
import { hasToken, removeKoraRecords } from "@/lib/hubspot";
import { seedDemo } from "@/lib/seed";
import { clearSettingsCache } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Nightly demo reset (TRD: Stage 6). Vercel calls this at 02:00 UTC (3am in Lagos)
 * with "Authorization: Bearer <CRON_SECRET>". It removes the demo's records from HubSpot,
 * then puts every lead, deal, message and setting back to Saturday 9 January, 9am.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorised", { status: 401 });
  const started = Date.now();
  let hubspot: unknown = "not connected";
  if (hasToken()) {
    try { hubspot = await removeKoraRecords(); } catch (e) { hubspot = `clean-up failed: ${(e as Error).message}`; }
  }
  await seedDemo();
  clearSettingsCache();
  revalidatePath("/", "layout");
  return Response.json({ ok: true, hubspot, seconds: Math.round((Date.now() - started) / 100) / 10 });
}
