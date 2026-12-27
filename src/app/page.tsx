import { CalendarCheck, FileCheck2, Handshake, PhoneCall, ShieldCheck, UserRound } from "lucide-react";
import { Calculator } from "@/components/site/Calculator";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { EstateCard } from "@/components/site/EstateCard";
import { Footer } from "@/components/site/Footer";
import { DemoBar, Header } from "@/components/site/Header";
import { Hero } from "@/components/site/Hero";
import { Reveal } from "@/components/ui/motion";
import { getEstates } from "@/lib/data";
import { getNow } from "@/lib/settings";
import { openSlots } from "@/lib/slots";

export const dynamic = "force-dynamic";

const STEPS = [
  { icon: PhoneCall, t: "Tell us what you want", d: "Pick an estate and a budget. It takes under a minute." },
  { icon: UserRound, t: "Your agent calls you", d: "One named agent, usually within the hour during working time." },
  { icon: CalendarCheck, t: "Saturday inspection", d: "We show you the actual plot or home, with reminders before the day." },
  { icon: FileCheck2, t: "Deposit and allocation", d: "Pay outright or on a plan, and get your allocation documents." },
];

export default async function Home() {
  const [estates, now] = await Promise.all([getEstates(), getNow()]);
  const slots = await openSlots(now);
  const lite = estates.map((e) => ({ slug: e.slug, name: e.name, area: e.area, kind: e.kind, units: e.units }));

  return (
    <>
      <DemoBar />
      <Header dark />
      <main id="main">
        <Hero />

        <section id="estates" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6 lg:py-28">
          <Reveal className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-bold uppercase tracking-wider text-lime-700">Our estates</p>
              <h2 className="display mt-2 text-4xl font-semibold text-plum-800 sm:text-5xl">Four places to start</h2>
            </div>
            <p className="max-w-md text-[17px] text-ink/70">Two estates of land to build on or hold, and two of finished and off-plan homes. Every price below is the full price for that plot or home.</p>
          </Reveal>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {estates.map((e, i) => <EstateCard key={e.slug} e={e} i={i} />)}
          </div>
        </section>

        <section id="calculator" className="scroll-mt-20 bg-plum-50/70 py-20 lg:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Reveal className="mb-10 max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-wider text-lime-700">Payment plans</p>
              <h2 className="display mt-2 text-4xl font-semibold text-plum-800 sm:text-5xl">See exactly what you'd pay</h2>
              <p className="mt-4 text-[17px] text-ink/70">Pay outright for the best price, or put down 30% and spread the rest over 6 or 12 months. No hidden fees after your deposit.</p>
            </Reveal>
            <Reveal><Calculator estates={lite} /></Reveal>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6 lg:py-28">
          <Reveal className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-wider text-lime-700">How buying works</p>
            <h2 className="display mt-2 text-4xl font-semibold text-plum-800 sm:text-5xl">From first message to allocation</h2>
          </Reveal>
          <div className="relative mt-12">
            <div aria-hidden className="absolute left-0 right-0 top-7 hidden h-0.5 bg-gradient-to-r from-lime-400 via-plum-200 to-plum-100 md:block" />
            <ol className="relative grid gap-5 md:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.t} className="list-none">
                  <Reveal delay={i * 0.1}>
                    <span className="relative grid h-14 w-14 place-items-center rounded-2xl bg-plum-800 text-lime-400 shadow-lg"><s.icon size={24} /></span>
                    <p className="mt-5 text-sm font-bold text-lime-700">Step {i + 1}</p>
                    <h3 className="display mt-1 text-2xl font-semibold text-plum-800">{s.t}</h3>
                    <p className="mt-2 text-ink/70">{s.d}</p>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
          <div className="mt-16 grid gap-4 md:grid-cols-3">
            {[
              { icon: ShieldCheck, t: "Documents first", d: "See the survey plan and title documents before you pay anything." },
              { icon: Handshake, t: "One agent, start to finish", d: "The person who calls you is the person who hands you the keys." },
              { icon: CalendarCheck, t: "Your price is locked", d: "Once your deposit is in, your price never moves." },
            ].map((x, i) => (
              <Reveal key={x.t} delay={i * 0.08}>
                <div className="flex h-full gap-4 rounded-3xl border border-line bg-white p-6">
                  <x.icon className="shrink-0 text-plum-600" size={26} />
                  <div><h3 className="font-bold text-plum-800">{x.t}</h3><p className="mt-1 text-ink/70">{x.d}</p></div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="enquire" className="scroll-mt-16 bg-plum-800 py-20 text-white lg:py-28">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
            <Reveal>
              <p className="text-sm font-bold uppercase tracking-wider text-lime-400">Enquire or book</p>
              <h2 className="display mt-2 text-4xl font-semibold sm:text-5xl">Talk to an agent today</h2>
              <p className="mt-4 text-[17px] text-plum-100">Tell us a little about what you want. Your agent calls you back, sends the brochure on WhatsApp, and can book you on the next inspection.</p>
              <ul className="mt-8 space-y-3 text-plum-100">
                {["No obligation, no pressure", "Video tours for buyers abroad", "Reminders before your inspection"].map((t) => <li key={t} className="flex items-center gap-3"><span className="h-2 w-2 rounded-full bg-lime-400" />{t}</li>)}
              </ul>
            </Reveal>
            <Reveal delay={0.1}><div className="rounded-[28px] bg-plum-900/60 p-5 ring-1 ring-white/10 sm:p-8"><EnquiryForm estates={lite} slots={slots} dark /></div></Reveal>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
