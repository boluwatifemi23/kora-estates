import Link from "next/link";
import { desc, eq, isNull } from "drizzle-orm";
import { ArrowLeft, Flame, Inbox, Timer } from "lucide-react";
import { db, schema } from "@/db";
import { Logo } from "@/components/site/Logo";
import { ESTATES } from "@/lib/estates-data";
import { nairaShort } from "@/lib/money";
import { STAGE_LABEL, type Stage } from "@/lib/options";
import { prettyPhone } from "@/lib/phone";
import { getNow } from "@/lib/settings";
import { fmtDay, fmtTime, fmtWhen, workingHoursBetween } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sales console" };

const GRADE: Record<string, string> = { hot: "bg-lime-400 text-plum-950", warm: "bg-plum-100 text-plum-800", cold: "bg-stone-100 text-muted" };

export default async function Console({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const highlight = Number((await searchParams).new) || 0;
  const now = await getNow();
  const [rows, agents, openTimers] = await Promise.all([
    db.select({ l: schema.leads, d: schema.deals }).from(schema.leads).leftJoin(schema.deals, eq(schema.deals.leadId, schema.leads.id)).orderBy(desc(schema.leads.createdAt)).limit(30).all(),
    db.select().from(schema.agents).all(),
    db.select().from(schema.timers).where(isNull(schema.timers.doneAt)).all(),
  ]);
  const name = Object.fromEntries(agents.map((a) => [a.id, a.name]));
  const due = Object.fromEntries(openTimers.map((t) => [t.leadId, t.dueAt]));
  const today = rows.filter((r) => r.l.createdAt.slice(0, 10) === now.slice(0, 10)).length;
  const hot = rows.filter((r) => r.l.grade === "hot" && r.d?.stage === "new").length;
  const overdue = openTimers.filter((t) => t.dueAt < now).length;

  return (
    <div className="min-h-dvh bg-mist">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden rounded-full bg-plum-50 px-3 py-1.5 font-semibold text-plum-800 sm:inline">Demo clock: {fmtDay(now)}, {fmtTime(now)}</span>
            <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-plum-700"><ArrowLeft size={16} />Website</Link>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <p className="text-sm font-bold uppercase tracking-wider text-lime-700">Sales console · preview</p>
        <h1 className="display mt-1 text-4xl font-semibold text-plum-800">Latest enquiries</h1>
        <p className="mt-2 max-w-2xl text-ink/70">Every website enquiry lands here scored, graded and assigned. The full console, with agent queues, the pipeline board and the automation, arrives in the next stages.</p>

        <div className="mt-6 grid grid-cols-3 gap-3 sm:max-w-xl">
          {[[Inbox, today, "today"], [Flame, hot, "hot, not called"], [Timer, overdue, "first calls late"]].map(([Icon, n, l]) => {
            const I = Icon as typeof Inbox;
            return <div key={String(l)} className="rounded-2xl border border-line bg-white p-4"><I size={18} className="text-plum-500" /><p className="display mt-2 text-3xl font-semibold text-plum-800">{String(n)}</p><p className="text-sm text-muted">{String(l)}</p></div>;
          })}
        </div>

        <div className="mt-6 overflow-x-auto rounded-3xl border border-line bg-white">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-plum-800 text-xs uppercase tracking-wider text-plum-100">
              <tr><th className="p-3 pl-5">Received</th><th className="p-3">Buyer</th><th className="p-3">Estate</th><th className="p-3">Score</th><th className="p-3">Agent</th><th className="p-3">Stage</th><th className="p-3 pr-5">First call</th></tr>
            </thead>
            <tbody>
              {rows.map(({ l, d }) => {
                const dueAt = due[l.id];
                const late = dueAt && dueAt < now;
                return (
                  <tr key={l.id} className={`border-t border-line ${l.id === highlight ? "bg-lime-50" : ""}`}>
                    <td className="p-3 pl-5 whitespace-nowrap text-muted">{fmtWhen(l.createdAt, now)}</td>
                    <td className="p-3"><b className="block">{l.name}{l.id === highlight && <span className="ml-2 rounded-full bg-lime-400 px-2 py-0.5 text-[11px] text-plum-950">You</span>}</b><span className="text-muted">{prettyPhone(l.phone)}</span></td>
                    <td className="p-3">{ESTATES.find((e) => e.slug === l.estate)?.name}<span className="block text-muted">{d ? nairaShort(d.amount) : ""}</span></td>
                    <td className="p-3"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold ${GRADE[l.grade]}`}>{l.score} · {l.grade[0].toUpperCase() + l.grade.slice(1)}</span></td>
                    <td className="p-3">{name[l.agentId ?? ""] ?? "-"}</td>
                    <td className="p-3">{d ? STAGE_LABEL[d.stage as Stage] : "-"}</td>
                    <td className="p-3 pr-5 whitespace-nowrap">{l.firstCallAt ? <span className="text-muted">Called</span> : dueAt ? <span className={late ? "font-bold text-danger" : "font-semibold"}>{late ? `Late by ${Math.max(1, Math.round(workingHoursBetween(dueAt, now) * 60))} min` : `Due ${fmtWhen(dueAt, now)}`}</span> : "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
