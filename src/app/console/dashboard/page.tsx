import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Funnel, LeadsByWeek, MoneyBars, SERIES, SimpleBars } from "@/components/charts/charts";
import { Card, PageHead } from "@/components/console/ui";
import { ExportExcel } from "@/components/ExportExcel";
import { getDashboard } from "@/lib/dashboard";
import { nairaShort } from "@/lib/money";
import { getNow } from "@/lib/settings";
import { fmtDay, shortDay } from "@/lib/time";
import { getViewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

const pct = (x: number) => `${Math.round(x * 100)}%`;
const mins = (m: number) => (m < 60 ? `${Math.round(m)} min` : `${(m / 60).toFixed(1)} h`);

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const days = (await searchParams).days === "60" ? 60 : 30;
  const [v, now] = await Promise.all([getViewer(), getNow()]);
  if (v.role === "agent") return <div className="mx-auto max-w-lg py-16 text-center"><h1 className="display text-3xl font-semibold text-plum-800">The dashboard is for the manager and marketing</h1><p className="mt-3 text-muted">Switch to Zainab or Tobi in "Viewing as" to see it.</p></div>;
  const d = await getDashboard(now, days);
  const change = d.kpi.leadsPrev ? (d.kpi.leads - d.kpi.leadsPrev) / d.kpi.leadsPrev : 0;
  const tableCls = "w-full min-w-[560px] text-left text-sm";

  return (
    <div className="flex flex-col gap-6">
      <PageHead eyebrow={`Last ${days} days to ${fmtDay(now)}`} title="Dashboard" sub="Where buyers come from, how far they get, who converts them, and what's likely to close."
        action={<nav className="flex gap-1 rounded-2xl border border-line bg-white p-1">{[30, 60].map((n) => <Link key={n} href={`/console/dashboard${n === 60 ? "?days=60" : ""}`} className={`min-h-10 rounded-xl px-4 py-2 text-sm font-semibold ${days === n ? "bg-lime-400 text-plum-950" : "text-muted hover:text-ink"}`}>{n} days</Link>)}</nav>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5" data-tour="kpis">
        <Card className="p-4"><p className="text-sm text-muted">Enquiries</p><p className="display mt-1 text-3xl font-semibold text-plum-800">{d.kpi.leads}</p><p className={`mt-1 flex items-center gap-1 text-xs font-semibold ${change >= 0 ? "text-lime-700" : "text-danger"}`}>{change >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{pct(Math.abs(change))} vs the {days} days before</p></Card>
        <Card className="p-4"><p className="text-sm text-muted">Enquiry to deposit</p><p className="display mt-1 text-3xl font-semibold text-plum-800">{pct(d.kpi.conversion)}</p><p className="mt-1 text-xs text-muted">of enquiries in the period</p></Card>
        <Card className="p-4"><p className="text-sm text-muted">Speed to first call</p><p className="display mt-1 text-3xl font-semibold text-plum-800">{mins(d.kpi.speed)}</p><p className="mt-1 text-xs text-muted">median, working time</p></Card>
        <Card className="p-4"><p className="text-sm text-muted">Inspection no-shows</p><p className="display mt-1 text-3xl font-semibold text-plum-800">{pct(d.kpi.noshowRate)}</p><p className="mt-1 text-xs text-muted">of inspections held</p></Card>
        <section className="col-span-2 rounded-3xl bg-plum-800 p-4 text-white lg:col-span-1"><p className="text-sm text-plum-200">Forecast</p><p className="display mt-1 text-3xl font-semibold text-lime-400">{nairaShort(d.kpi.forecast)}</p><p className="mt-1 text-xs text-plum-200">from {nairaShort(d.kpi.openValue)} open · {nairaShort(d.kpi.wonValue)} won</p></section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="p-5">
          <h2 className="display text-xl font-semibold text-plum-800">Enquiries per week, by source</h2>
          <p className="mb-4 text-sm text-muted">Weeks starting on the date shown.</p>
          <LeadsByWeek labels={d.weeks.map(shortDay)} series={d.bySourceWeek} />
        </Card>
        <Card className="p-5">
          <h2 className="display text-xl font-semibold text-plum-800">How far buyers get</h2>
          <p className="mb-4 text-sm text-muted">Enquiries in the period, by the furthest stage they reached.</p>
          <Funnel labels={d.funnel.map((f) => f.label)} values={d.funnel.map((f) => f.n)} />
        </Card>
      </div>

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="display text-xl font-semibold text-plum-800">Sources</h2><p className="text-sm text-muted">Which channels bring buyers who pay. Use this to decide where the ad money goes.</p></div>
          <ExportExcel name={`kora-sources-${now.slice(0, 10)}.xlsx`} rows={[["Source", "Enquiries", "Hot", "Inspected", "Deposits", "Conversion", "Revenue (NGN)"], ...d.sourceTable.map((s) => [s.source, s.leads, s.hot, s.inspected, s.won, pct(s.conversion), s.revenue])]} /></div>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Sources table"><table className={tableCls}>
          <thead className="bg-plum-50 text-xs uppercase tracking-wider text-plum-800"><tr><th className="p-3">Source</th><th className="p-3 text-right">Enquiries</th><th className="p-3 text-right">Hot</th><th className="p-3 text-right">Inspected</th><th className="p-3 text-right">Deposits</th><th className="p-3 text-right">Conversion</th><th className="p-3 text-right">Revenue</th></tr></thead>
          <tbody>{d.sourceTable.map((s, i) => <tr key={s.source} className="border-t border-line"><td className="p-3 font-semibold"><span className="mr-2 inline-block h-3 w-3 rounded-[3px] align-middle" style={{ background: SERIES[i] }} />{s.source}</td><td className="tabular p-3 text-right">{s.leads}</td><td className="tabular p-3 text-right">{s.hot}</td><td className="tabular p-3 text-right">{s.inspected}</td><td className="tabular p-3 text-right">{s.won}</td><td className="tabular p-3 text-right font-semibold">{pct(s.conversion)}</td><td className="tabular p-3 text-right">{nairaShort(s.revenue)}</td></tr>)}</tbody>
        </table></div>
      </Card>

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="display text-xl font-semibold text-plum-800">Agents</h2><p className="text-sm text-muted">Speed and results for enquiries received in the period.</p></div>
          <ExportExcel name={`kora-agents-${now.slice(0, 10)}.xlsx`} rows={[["Agent", "Enquiries", "Median first call (min)", "First calls on time", "Inspections attended", "Deposits", "Conversion", "Revenue (NGN)"], ...d.agentTable.map((a) => [a.name, a.leads, Math.round(a.speed), pct(a.ontime), a.inspections, a.won, pct(a.conversion), a.revenue])]} /></div>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Agents table"><table className={tableCls}>
          <thead className="bg-plum-50 text-xs uppercase tracking-wider text-plum-800"><tr><th className="p-3">Agent</th><th className="p-3 text-right">Enquiries</th><th className="p-3 text-right">First call</th><th className="p-3 text-right">On time</th><th className="p-3 text-right">Inspections</th><th className="p-3 text-right">Deposits</th><th className="p-3 text-right">Revenue</th></tr></thead>
          <tbody>{[...d.agentTable].sort((a, b) => b.revenue - a.revenue).map((a, i) => <tr key={a.id} className="border-t border-line"><td className="p-3 font-semibold">{i === 0 && a.revenue > 0 && <span className="mr-2 rounded-full bg-lime-400 px-2 py-0.5 text-[11px] font-bold text-plum-950">Top</span>}{a.name}</td><td className="tabular p-3 text-right">{a.leads}</td><td className="tabular p-3 text-right">{mins(a.speed)}</td><td className={`tabular p-3 text-right font-semibold ${a.ontime < 0.7 ? "text-danger" : ""}`}>{pct(a.ontime)}</td><td className="tabular p-3 text-right">{a.inspections}</td><td className="tabular p-3 text-right">{a.won}</td><td className="tabular p-3 text-right">{nairaShort(a.revenue)}</td></tr>)}</tbody>
        </table></div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2">
          <h2 className="display text-xl font-semibold text-plum-800">Forecast by stage</h2>
          <p className="mb-4 text-sm text-muted">Open deal value, and the value likely to close using each stage's win rate.</p>
          <MoneyBars labels={d.forecastByStage.map((f) => f.label)} open={d.forecastByStage.map((f) => f.open)} weighted={d.forecastByStage.map((f) => Math.round(f.weighted))} />
        </Card>
        <Card className="p-5">
          <h2 className="display text-xl font-semibold text-plum-800">Why deals were lost</h2>
          <p className="mb-4 text-sm text-muted">Closed as lost in the period.</p>
          <SimpleBars horizontal label="Deals lost, by reason" labels={d.lost.map((l) => l.reason)} values={d.lost.map((l) => l.n)} color="#c8662e" />
        </Card>
      </div>

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="display text-xl font-semibold text-plum-800">Estates</h2><p className="text-sm text-muted">Demand and sales by estate.</p></div>
          <ExportExcel name={`kora-estates-${now.slice(0, 10)}.xlsx`} rows={[["Estate", "Enquiries", "Deposits", "Revenue (NGN)", "Open pipeline (NGN)"], ...d.estateTable.map((e) => [e.estate, e.leads, e.won, e.revenue, e.pipeline])]} /></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {d.estateTable.map((e) => {
            const max = Math.max(...d.estateTable.map((x) => x.leads), 1);
            return (
              <div key={e.estate} className="rounded-2xl bg-plum-50/70 p-4">
                <p className="font-bold text-plum-800">{e.estate}</p>
                <p className="display mt-1 text-2xl font-semibold">{e.leads} <span className="text-sm font-normal text-muted">enquiries</span></p>
                <div className="mt-2 h-2 rounded-full bg-white"><div className="h-full rounded-full bg-[#7446b0]" style={{ width: `${(e.leads / max) * 100}%` }} /></div>
                <p className="mt-2 text-sm text-muted">{e.won} {e.won === 1 ? "deposit" : "deposits"} · {nairaShort(e.revenue)} won · {nairaShort(e.pipeline)} open</p>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
