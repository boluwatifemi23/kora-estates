import Link from "next/link";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { Mark } from "@/components/site/Logo";
import { stopSequence } from "@/lib/automation";
import { unsubToken } from "@/lib/email";
import { getNow } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Unsubscribe" };

/* BR-20: one click, no login. The signed token stops anyone unsubscribing someone else. */
export default async function Unsubscribe({ searchParams }: { searchParams: Promise<{ l?: string; t?: string }> }) {
  const { l, t } = await searchParams;
  const id = Number(l);
  const ok = !!id && t === unsubToken(id);
  if (ok) {
    const lead = await db.select().from(schema.leads).where(eq(schema.leads.id, id)).get();
    if (lead && !lead.optedOut) {
      const now = await getNow();
      await db.update(schema.leads).set({ optedOut: true, updatedAt: now }).where(eq(schema.leads.id, id));
      await stopSequence(id, "Unsubscribed", now);
      await db.insert(schema.activities).values({ leadId: id, kind: "email", by: lead.name, note: "Unsubscribed from emails", at: now });
    }
  }
  return (
    <main id="main" className="grid min-h-dvh place-items-center bg-plum-800 px-6 text-center text-white">
      <div className="max-w-md">
        <div className="mx-auto w-fit"><Mark size={48} /></div>
        <h1 className="display mt-6 text-4xl font-semibold">{ok ? "You're unsubscribed" : "That link didn't work"}</h1>
        <p className="mt-3 text-plum-100">{ok ? "You won't get any more emails from Kora Estates about this enquiry. Your agent can still call you if you asked them to." : "The unsubscribe link may be incomplete. Copy the whole link from the email and try again."}</p>
        <Link href="/" className="mt-8 inline-flex min-h-12 items-center rounded-full bg-lime-400 px-6 font-bold text-plum-950">Back to Kora Estates</Link>
      </div>
    </main>
  );
}
