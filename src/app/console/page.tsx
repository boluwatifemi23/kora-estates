import Link from "next/link";
import { and, count, eq, gte, notInArray, sql } from "drizzle-orm";
import { CalendarCheck2, Flame, Inbox, Timer } from "lucide-react";
import { db, schema } from "@/db";
import { QueueList } from "@/components/console/QueueList";
import { Avatar, Card, PageHead } from "@/components/console/ui";
import { agentsList, getQueue, getTeam } from "@/lib/console-data";
import { ESTATES } from "@/lib/estates-data";
import { nairaShort } from "@/lib/money";
import { getNow } from "@/lib/settings";
import { fmtDay, fmtTime, fmtWhen, workingHoursBetween } from "@/lib/time";
import { getViewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Today" };

function late(due: string, now: string) {
  const m = Math.round(workingHoursBetween(due, now) * 60);
  return m < 60 ? `${Math.max(1, m)} min late` : m < 600 ? `${Math.round(m / 60)} working hours late` : `${Math.round(m / 600)} working days late`;
}

export default async function Today() {
  const [v, now] = await Promise.all([getViewer(), getNow()]);
  const [items, agents] = await Promise.all([getQueue(v, now), agentsList()]);
  const team = v.role === "agent" ? [] : await getTeam(now);
  const mineCond = v.role === "agent" ? [eq(schema.leads.agentId, v.id)] : [];
  const [today, pipeline] = await Promise.all([
    db.select({ n: count() }).from(schema.leads).where(and(gte(schema.leads.createdAt, now.slice(0, 10)), ...mineCond)).get(),
    db.select({ n: count(), amt: sql<number>`sum(${schema.deals.amount})` }).from(schema.deals).innerJoin(schema.leads, eq(schema.leads.id, schema.deals.leadId)).where(and(notInArray(schema.deals.stage, ["won", "lost"]), ...mineCond)).get(),
  ]);
  const estateName = Object.fromEntries(ESTATES.map((e) => [e.slug, e.name]));
  const agentName = Object.fromEntries(agents.map((a) => [a.id, a.name]));
  const whenLabel = Object.fromEntries(items.map((it) => [it.key,
    it.kind === "late" ? late(it.when, now) : it.kind === "call" ? `due ${fmtTime(it.when)}` : it.kind.startsWith("inspection") ? `${it.when.slice(0, 10) === now.slice(0, 10) ? "today" : fmtDay(it.when)}, ${fmtTime(it.when)}` : `since ${fmtDay(it.when)}`]));
  const NOW_KINDS = ["late", "inspection-mark", "call", "inspection-today", "offer"];
  const nowItems = items.filter((i) => NOW_KINDS.includes(i.kind));
  const laterItems = items.filter((i) => !NOW_KINDS.includes(i.kind));
  const lateN = items.filter((i) => i.kind === "late").length;
  const hotN = items.filter((i) => (i.kind === "late" || i.kind === "call") && i.grade === "hot").length;
  const inspToday = items.filter((i) => i.kind === "inspection-today").length;
  const first = v.name.split(" ")[0];

  return (
    <div className="flex flex-col gap-6">
      <PageHead eyebrow={`${fmtDay(now)} · ${fmtTime(now)}`} title={`Good ${Number(now.slice(11, 13)) < 12 ? "morning" : Number(now.slice(11, 13)) < 17 ? "afternoon" : "evening"}, ${first}`} sub={v.role === "agent" ? "Your leads, most urgent first. Call the red ones now." : v.role === "marketing" ? "What the sales team is working on. You can look at everything; changes are for the sales team." : "Everything your team needs to do, most urgent first."} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { icon: Timer, n: lateN, l: "first calls late", red: lateN > 0 },
          { icon: Flame, n: hotN, l: "hot leads to call" },
          { icon: CalendarCheck2, n: inspToday, l: "inspections today" },
          { icon: Inbox, n: today?.n ?? 0, l: "new enquiries today" },
        ].map((s) => (
          <Card key={s.l} className={`p-4 ${s.red ? "border-red-200 bg-red-50/50" : ""}`}>
            <s.icon size={18} className={s.red ? "text-danger" : "text-plum-500"} />
            <p className={`display mt-2 text-3xl font-semibold ${s.red ? "text-danger" : "text-plum-800"}`}>{s.n}</p>
            <p className="text-sm text-muted">{s.l}</p>
          </Card>
        ))}
      </div>

      <div className={`grid items-start gap-6 ${team.length ? "xl:grid-cols-[1fr_360px]" : ""}`}>
        <section className="min-w-0" data-tour="now">
          <div className="mb-3 flex items-end justify-between"><h2 className="display text-2xl font-semibold text-plum-800">Do now</h2><p className="text-sm text-muted">{nowItems.length} to do</p></div>
          <QueueList items={nowItems} estateName={estateName} agentName={agentName} whenLabel={whenLabel} showAgent={v.role !== "agent"} limit={12} empty="Nothing urgent. Every new lead has been called." />
          <div className="mb-3 mt-8 flex items-end justify-between"><h2 className="display text-2xl font-semibold text-plum-800">Follow up</h2><p className="text-sm text-muted">{laterItems.length} waiting</p></div>
          <QueueList items={laterItems} estateName={estateName} agentName={agentName} whenLabel={whenLabel} showAgent={v.role !== "agent"} limit={6} empty="No follow-ups due." />
        </section>
        {team.length > 0 && (
          <aside className="flex min-w-0 flex-col gap-4">
            <Card className="p-5">
              <h2 className="display text-xl font-semibold text-plum-800">The team</h2>
              <ul className="mt-3 divide-y divide-line">
                {team.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-3">
                    <Avatar name={t.name} size={36} />
                    <div className="min-w-0 flex-1"><p className="font-semibold">{t.name}</p><p className="text-xs text-muted">{t.open} open · {t.inspections} inspections this week · {t.won} won in 30 days</p></div>
                    {t.late > 0 ? <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-800">{t.late} late</span> : <span className="rounded-full bg-lime-100 px-2 py-0.5 text-xs font-bold text-lime-700">On time</span>}
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="bg-plum-800 p-5 text-white">
              <p className="text-sm text-plum-200">Open pipeline</p>
              <p className="display mt-1 text-4xl font-semibold text-lime-400">{nairaShort(Number(pipeline?.amt ?? 0))}</p>
              <p className="text-sm text-plum-200">{pipeline?.n ?? 0} open deals</p>
              <Link href="/console/pipeline" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-lime-400 px-4 text-sm font-bold text-plum-950">Open the pipeline</Link>
            </Card>
          </aside>
        )}
      </div>
      <p className="text-xs text-muted">Times are working time: Monday to Saturday, 8am to 6pm. Last updated {fmtWhen(now, now)}.</p>
    </div>
  );
}
