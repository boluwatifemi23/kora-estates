import Link from "next/link";
import { eq, desc } from "drizzle-orm";
import { CalendarDays, MessageCircle, PhoneCall } from "lucide-react";
import { db, schema } from "@/db";
import { Footer } from "@/components/site/Footer";
import { DemoBar, Header } from "@/components/site/Header";
import { Confetti } from "@/components/site/Confetti";
import { fmtLongDay, fmtTime } from "@/lib/time";
import { ESTATES } from "@/lib/estates-data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Thank you" };

export default async function ThankYou({ searchParams }: { searchParams: Promise<{ l?: string }> }) {
  const id = Number((await searchParams).l);
  const lead = id ? await db.select().from(schema.leads).where(eq(schema.leads.id, id)).get() : undefined;
  const agent = lead?.agentId ? await db.select().from(schema.agents).where(eq(schema.agents.id, lead.agentId)).get() : undefined;
  const insp = lead ? await db.select().from(schema.inspections).where(eq(schema.inspections.leadId, lead.id)).orderBy(desc(schema.inspections.id)).get() : undefined;
  const first = lead?.name.split(" ")[0] ?? "there";
  const estate = ESTATES.find((e) => e.slug === lead?.estate);

  return (
    <>
      <DemoBar />
      <Header />
      <main id="main" className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
        <Confetti />
        <p className="text-sm font-bold uppercase tracking-wider text-lime-700">Enquiry received</p>
        <h1 className="display mt-3 text-5xl font-semibold text-plum-800 sm:text-6xl">Thank you, {first}.</h1>
        <p className="mt-5 text-xl leading-relaxed text-ink/75">
          {agent ? <><b className="text-plum-800">{agent.name}</b> is your agent for {estate?.name ?? "Kora Estates"} and will call you shortly during working hours.</> : "An agent will call you shortly during working hours."}
        </p>
        <ol className="mt-10 space-y-4">
          {[
            { icon: PhoneCall, t: "A call from your agent", d: "Monday to Saturday, 8am to 6pm. Save the number when it rings." },
            { icon: MessageCircle, t: "Brochure on WhatsApp", d: "Prices, the site plan and payment options for your estate." },
            insp ? { icon: CalendarDays, t: `Inspection: ${fmtLongDay(insp.at)} at ${fmtTime(insp.at)}`, d: "We'll remind you the day before and on the morning." } : { icon: CalendarDays, t: "A Saturday inspection", d: "Your agent will offer you the next available time." },
          ].map((s, i) => (
            <li key={i} className="flex gap-4 rounded-3xl border border-line bg-white p-5">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-plum-800 text-lime-400"><s.icon size={22} /></span>
              <span><b className="block text-plum-800">{s.t}</b><span className="text-ink/70">{s.d}</span></span>
            </li>
          ))}
        </ol>
        <div className="mt-10 rounded-3xl bg-plum-800 p-6 text-white">
          <p className="font-bold text-lime-400">Trying the demo?</p>
          <p className="mt-1 text-plum-100">Open the sales console to see your enquiry: its score, the agent it went to and the timer for the first call.</p>
          <Link href={lead ? `/console?new=${lead.id}` : "/console"} className="mt-4 inline-flex min-h-11 items-center rounded-full bg-lime-400 px-5 font-bold text-plum-950">Open the sales console</Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
