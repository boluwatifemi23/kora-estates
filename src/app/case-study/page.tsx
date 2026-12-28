import Link from "next/link";
import { ArrowUpRight, Compass, FileDown, Mail, MonitorSmartphone, UserRound } from "lucide-react";
import { Footer } from "@/components/site/Footer";
import { DemoBar, Header } from "@/components/site/Header";
import { Reveal } from "@/components/ui/motion";

export const metadata = {
  title: "How it was built: Kora Estates case study",
  description: "A real estate lead-to-sale system on HubSpot: capture, scoring, round-robin assignment, first-call timers, email follow-up, a sales console and a dashboard. Designed and built by Aguedu Uchechukwu Gloria.",
  openGraph: { title: "Kora Estates: a lead-to-sale system on HubSpot", description: "Designed and built end to end by Aguedu Uchechukwu Gloria.", images: ["/cs/08-console-dashboard.jpg"] },
};

type Shot = { src: string; w: number; h: number; alt: string; caption: string };
const S = (src: string, w: number, h: number, alt: string, caption: string): Shot => ({ src: `/cs/${src}.jpg`, w, h, alt, caption });

const SECTIONS: { id: string; kicker: string; title: string; lead: string; points: string[]; shots: Shot[] }[] = [
  {
    id: "capture", kicker: "1 · Capture", title: "A website that qualifies every buyer",
    lead: "The enquiry form asks only what predicts a sale: budget, timeline, payment and whether the buyer wants to inspect. It records where they came from, blocks spam, and merges repeat enquiries into one lead.",
    points: ["Scored out of 100 the moment it arrives: 70+ Hot, 40+ Warm", "Given to the next available agent in turn", "Real confirmation and inspection emails sent through Resend"],
    shots: [
      S("01-enquiry-form", 1600, 754, "Kora Estates enquiry form with budget, timeline and estate fields", "The live enquiry form."),
      S("02-thank-you", 1600, 736, "Thank-you page naming the buyer's agent and inspection time", "The buyer is told who will call and when their inspection is."),
      S("03-email-welcome", 1435, 665, "Branded welcome email with estate price and agent name", "A real email in Gmail: brochure, price and agent, seconds after the enquiry."),
      S("04-email-inspection", 1430, 570, "Inspection confirmation email", "Inspection confirmed, with reminders the day before and on the morning."),
    ],
  },
  {
    id: "console", kicker: "2 · Sales console", title: "What every agent should do next",
    lead: "Agents and the sales manager work from one console. Today lists what is due, most urgent first, with a clock on every first call: one working hour for Hot leads, four for Warm.",
    points: ["Late leads move to the next agent at twice the limit, then to the manager", "Call, WhatsApp, inspection and notes logged on every lead", "Drag-and-drop pipeline; every move syncs to HubSpot"],
    shots: [
      S("05-console-today", 1600, 748, "Sales console Today screen with the call queue and team panel", "Today: first calls due, inspections and offers, with each agent's on-time record."),
      S("06-console-leads", 1600, 776, "Leads list with score, stage, source and agent", "Every lead with its score, stage, source and agent, exportable to Excel."),
      S("07-console-pipeline", 1600, 753, "Pipeline board with deals by stage", "Seven stages from New enquiry to Deposit paid, with open value and forecast."),
    ],
  },
  {
    id: "hubspot", kicker: "3 · HubSpot CRM", title: "A real HubSpot CRM, set up properly",
    lead: "Every enquiry becomes a HubSpot contact with a linked deal. The app runs the rules itself because HubSpot's free plan has no workflows, and it uses 8 of the 10 custom properties the plan allows.",
    points: ["Service-key API integration with a queue that retries failures and respects rate limits", "Custom properties for score, grade, agent, estate, source and inspection", "Saved views for Hot leads and each agent; pipeline stages renamed to the sales process; Naira currency"],
    shots: [
      S("11-hubspot-contacts", 1600, 680, "HubSpot contacts list with Kora agent, grade, score and estate columns", "HubSpot contacts with the Kora fields as columns."),
      S("12-hubspot-contact-record", 1413, 862, "HubSpot contact record showing Kora score, grade, agent and linked deal", "A contact record: Kora fields on the left, the linked deal in Naira on the right."),
      S("13-hubspot-hot-leads", 1428, 445, "HubSpot saved view filtered to Hot leads", "A saved view of Hot leads only."),
      S("14-hubspot-deals-board", 1545, 862, "HubSpot deals board with the Kora pipeline stages", "The HubSpot deal pipeline, renamed to match the sales process."),
      S("10-console-sync-log", 1600, 747, "Sync log of HubSpot API calls with results and links", "The sync log: every API call, its result and a link to the record in HubSpot."),
      S("15-setup-terminal", 1210, 1015, "Terminal output creating HubSpot properties and renaming stages", "One command creates the properties and renames the stages in a new HubSpot account."),
    ],
  },
  {
    id: "insight", kicker: "4 · Insight", title: "Where the money is",
    lead: "The dashboard shows enquiries, enquiry-to-deposit rate, speed to first call, no-shows and a forecast weighted by each stage's win rate, with tables by source, agent and estate.",
    points: ["30- and 60-day views", "Every table exports to Excel", "Managers change time limits, scoring and email wording in Settings, with an audit log"],
    shots: [
      S("08-console-dashboard", 1600, 744, "Dashboard KPIs and enquiries by source chart", "KPIs and enquiries per week by source."),
      S("09-console-forecast", 1600, 739, "Forecast by stage chart and estate performance", "Forecast by stage, lost reasons and demand by estate."),
    ],
  },
];

const STACK = ["Next.js 16", "TypeScript", "HubSpot CRM API", "Resend", "Turso (libSQL)", "Drizzle ORM", "Tailwind CSS", "Chart.js", "Vercel"];

function Figure({ s, wide }: { s: Shot; wide?: boolean }) {
  return (
    <figure className={wide ? "md:col-span-2" : ""}>
      <a href={s.src} target="_blank" rel="noopener" className="block overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:shadow-lg focus-visible:shadow-lg" aria-label={`Open full size: ${s.alt}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={s.src} width={s.w} height={s.h} alt={s.alt} loading="lazy" decoding="async" className="h-auto w-full" />
      </a>
      <figcaption className="mt-2 text-sm text-muted">{s.caption}</figcaption>
    </figure>
  );
}

export default function CaseStudy() {
  return (
    <>
      <DemoBar />
      <Header />
      <main id="main">
        <section className="bg-plum-900 text-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <p className="text-sm font-bold uppercase tracking-wider text-lime-400">Case study · Portfolio project</p>
            <h1 className="display mt-3 max-w-3xl text-4xl font-semibold leading-tight sm:text-6xl">No lead goes <span className="text-lime-400">cold.</span></h1>
            <p className="mt-5 max-w-2xl text-lg text-plum-100">A real estate lead-to-sale system on HubSpot: every enquiry is scored, assigned, chased and tracked until it becomes a deposit or is closed with a reason. Designed and built end to end by <b className="text-white">Aguedu Uchechukwu Gloria</b>.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-lime-400 px-6 font-bold text-plum-950 hover:bg-lime-300"><MonitorSmartphone size={18} />Try the live site</Link>
              <Link href="/console?tour=0" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/30 px-6 font-semibold hover:bg-white/10"><Compass size={18} />2-minute console tour</Link>
              <a href="/cs/Kora_Estates_Case_Study.pdf" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/30 px-6 font-semibold hover:bg-white/10"><FileDown size={18} />Case study PDF</a>
            </div>
            <dl className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[["14", "pages, website and console"], ["12", "automations running on their own"], ["2", "live integrations: HubSpot, Resend"], ["0", "accessibility errors (WCAG 2.1 AA)"]].map(([n, l]) => (
                <div key={l} className="rounded-2xl bg-white/5 p-4"><dt className="sr-only">{l}</dt><dd><span className="display block text-4xl font-semibold text-lime-400">{n}</span><span className="text-sm text-plum-100">{l}</span></dd></div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid gap-8 md:grid-cols-3">
            <div><h2 className="text-sm font-bold uppercase tracking-wider text-plum-600">The problem</h2><p className="mt-2 text-ink/80">Lagos developers pay for ads, then lose most of the buyers they bring in: enquiries scattered across WhatsApp and DMs, slow first calls, no follow-up, and no idea which ads bring paying buyers.</p></div>
            <div><h2 className="text-sm font-bold uppercase tracking-wider text-plum-600">What I did</h2><p className="mt-2 text-ink/80">Wrote the business and technical requirements, designed the interface, built the database, rules engine, HubSpot and email integrations, dashboard and deployment, in six tested stages.</p></div>
            <div><h2 className="text-sm font-bold uppercase tracking-wider text-plum-600">Built with</h2><ul className="mt-3 flex flex-wrap gap-2">{STACK.map((t) => <li key={t} className="rounded-full bg-plum-50 px-3 py-1 text-sm font-medium text-plum-800">{t}</li>)}</ul></div>
          </div>
          <nav aria-label="Sections" className="mt-10 flex flex-wrap gap-2">
            {SECTIONS.map((s) => <a key={s.id} href={`#${s.id}`} className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-plum-800 hover:bg-plum-50">{s.kicker}</a>)}
          </nav>
        </section>

        {SECTIONS.map((sec, i) => (
          <section key={sec.id} id={sec.id} className={i % 2 ? "bg-white" : "bg-mist"}>
            <div className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
              <Reveal>
                <p className="text-sm font-bold uppercase tracking-wider text-plum-600">{sec.kicker}</p>
                <h2 className="display mt-2 text-3xl font-semibold text-plum-800 sm:text-4xl">{sec.title}</h2>
                <p className="mt-3 max-w-3xl text-lg text-ink/80">{sec.lead}</p>
                <ul className="mt-4 grid gap-2 sm:grid-cols-3">
                  {sec.points.map((p) => <li key={p} className="rounded-2xl border border-line bg-white p-4 text-sm text-ink/80"><span aria-hidden="true" className="mb-2 block h-1.5 w-8 rounded-full bg-lime-400" />{p}</li>)}
                </ul>
              </Reveal>
              <div className="mt-10 grid gap-8 md:grid-cols-2">
                {sec.shots.map((s, k) => <Figure key={s.src} s={s} wide={k === 0 && sec.shots.length % 2 === 1} />)}
              </div>
            </div>
          </section>
        ))}

        <section className="bg-plum-900 text-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 className="display text-3xl font-semibold sm:text-4xl">Want something like this for your team?</h2>
            <p className="mt-3 max-w-2xl text-plum-100">I design and build CRM systems, automation and integrations: HubSpot, Freshsales and custom builds. Every screenshot here comes from the live system.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="https://www.linkedin.com/in/uchechuwku-aguedu-gloria-0b62433b4" target="_blank" rel="noopener" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-lime-400 px-6 font-bold text-plum-950 hover:bg-lime-300"><UserRound size={18} />Connect on LinkedIn</a>
              <a href="mailto:uchechukwugloria44@gmail.com?subject=Kora%20Estates%20case%20study" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/30 px-6 font-semibold hover:bg-white/10"><Mail size={18} />Email me</a>
              <a href="https://gloria-portfolio-v2.vercel.app" target="_blank" rel="noopener" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/30 px-6 font-semibold hover:bg-white/10">More of my work<ArrowUpRight size={16} /></a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
