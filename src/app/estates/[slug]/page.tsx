import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CarFront, Check, MapPin } from "lucide-react";
import { Calculator } from "@/components/site/Calculator";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { Footer } from "@/components/site/Footer";
import { DemoBar, Header } from "@/components/site/Header";
import { SitePlan } from "@/components/site/SitePlan";
import { Reveal } from "@/components/ui/motion";
import { getEstate, getEstates } from "@/lib/data";
import { naira, nairaShort } from "@/lib/money";
import { getNow } from "@/lib/settings";
import { openSlots } from "@/lib/slots";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const e = await getEstate((await params).slug);
  return { title: e ? `${e.name}, ${e.area}` : "Estate" };
}

export default async function EstatePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [e, all, now] = await Promise.all([getEstate(slug), getEstates(), getNow()]);
  if (!e) notFound();
  const slots = await openSlots(now);
  const lite = all.map((x) => ({ slug: x.slug, name: x.name, area: x.area, kind: x.kind, units: x.units }));
  const others = all.filter((x) => x.slug !== e.slug);

  return (
    <>
      <DemoBar />
      <Header dark />
      <main id="main">
        <section className="bg-plum-800 text-white">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 pt-8 sm:px-6 lg:grid-cols-2 lg:pb-20">
            <div>
              <Link href="/#estates" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-plum-200 hover:text-white"><ArrowLeft size={16} />All estates</Link>
              <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-lime-400 px-3 py-1 text-sm font-bold text-plum-950">{e.status}</p>
              <h1 className="display mt-4 text-5xl font-semibold sm:text-6xl">{e.name}</h1>
              <p className="mt-3 flex items-center gap-2 text-lg text-plum-100"><MapPin size={18} />{e.area}, Lagos</p>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-plum-100">{e.blurb}</p>
              <div className="mt-8 flex flex-wrap items-end gap-6">
                <div><p className="text-sm text-plum-200">From</p><p className="display text-4xl font-semibold text-lime-400">{nairaShort(e.fromPrice)}</p></div>
                <Link href="#enquire" className="inline-flex min-h-12 items-center rounded-full bg-lime-400 px-6 font-bold text-plum-950 hover:bg-lime-300">Book an inspection</Link>
              </div>
            </div>
            <div className="overflow-hidden rounded-[32px] border border-white/10"><SitePlan variant={e.slug as "kora-bay"} className="aspect-[4/3] w-full" /></div>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.3fr_1fr]">
          <Reveal>
            <h2 className="display text-3xl font-semibold text-plum-800">{e.kind === "plots" ? "Plots and prices" : "Homes and prices"}</h2>
            <div className="mt-6 overflow-hidden rounded-3xl border border-line bg-white">
              <table className="w-full text-left">
                <thead className="bg-plum-50 text-sm text-plum-800"><tr><th className="p-4 font-semibold">{e.kind === "plots" ? "Plot" : "Home"}</th><th className="p-4 font-semibold">Size</th><th className="p-4 text-right font-semibold">Price</th></tr></thead>
                <tbody>
                  {e.units.map((u) => (
                    <tr key={u.id} className="border-t border-line"><td className="p-4 font-semibold">{u.label}</td><td className="p-4 text-muted">{u.size}</td><td className="tabular p-4 text-right font-semibold">{naira(u.price)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {e.features.map((f) => <li key={f} className="flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-line"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lime-400 text-plum-950"><Check size={14} strokeWidth={3} /></span>{f}</li>)}
            </ul>
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="display text-3xl font-semibold text-plum-800">Getting there</h2>
            <ul className="mt-6 divide-y divide-line rounded-3xl border border-line bg-white">
              {e.distances.map(([place, mins]) => (
                <li key={place} className="flex items-center justify-between gap-4 p-4"><span className="flex items-center gap-3"><CarFront size={18} className="text-plum-500" />{place}</span><span className="tabular font-semibold">{mins} min</span></li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-muted">Typical drive times outside rush hour.</p>
          </Reveal>
        </section>

        <section className="bg-plum-50/70 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 className="display mb-8 text-3xl font-semibold text-plum-800">Work out your payments</h2>
            <Calculator estates={lite} fixed={e.slug} />
          </div>
        </section>

        <section id="enquire" className="scroll-mt-16 mx-auto max-w-4xl px-4 py-16 sm:px-6">
          <h2 className="display text-4xl font-semibold text-plum-800">Ask about {e.name}</h2>
          <p className="mt-3 text-[17px] text-ink/70">An agent will call you back and can book you on the next inspection.</p>
          <div className="mt-8 rounded-[28px] border border-line bg-white p-5 sm:p-8"><EnquiryForm estates={lite} slots={slots} defaultEstate={e.slug} /></div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
          <h2 className="display text-2xl font-semibold text-plum-800">Other estates</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {others.map((o) => (
              <Link key={o.slug} href={`/estates/${o.slug}`} className="group flex items-center gap-4 rounded-2xl border border-line bg-white p-3 transition hover:border-plum-300">
                <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl"><SitePlan variant={o.slug as "kora-bay"} className="h-full w-full" animate={false} /></div>
                <div><p className="font-bold text-plum-800">{o.name}</p><p className="text-sm text-muted">{o.area} · from {nairaShort(o.fromPrice)}</p></div>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
