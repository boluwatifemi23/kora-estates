import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
import { LeadFilters } from "@/components/console/LeadFilters";
import { ExportExcel } from "@/components/ExportExcel";
import { BUDGETS, PAYMENTS, TIMELINES } from "@/lib/options";
import { Avatar, GradePill, PageHead, StagePill } from "@/components/console/ui";
import { agentsList, getLeads } from "@/lib/console-data";
import { ESTATES } from "@/lib/estates-data";
import { nairaShort } from "@/lib/money";
import { SOURCE_LABEL, STAGE_LABEL, type Stage } from "@/lib/options";
import { prettyPhone } from "@/lib/phone";
import { getNow } from "@/lib/settings";
import { fmtWhen } from "@/lib/time";
import { getViewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Leads" };

export default async function Leads({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const f = await searchParams;
  const [v, now, agents] = await Promise.all([getViewer(), getNow(), agentsList()]);
  const rows = await getLeads(v, f);
  const name = Object.fromEntries(agents.map((a) => [a.id, a.name]));
  const estate = Object.fromEntries(ESTATES.map((e) => [e.slug, e.name]));
  return (
    <div className="flex flex-col gap-5">
      <PageHead eyebrow={v.role === "agent" ? "Your leads" : "All leads"} title="Leads" sub={`${rows.length} ${rows.length === 1 ? "buyer" : "buyers"}${Object.values(f).some(Boolean) ? " match" : ""}. Newest first.`}
        action={<ExportExcel label="Export these to Excel" name={`kora-leads-${now.slice(0, 10)}.xlsx`} rows={[["Received", "Name", "Phone", "Email", "Estate", "Budget", "Buying", "Paying", "Source", "Score", "Grade", "Agent", "Stage", "Deal value (NGN)", "Lost reason"], ...rows.map(({ l, d }) => [l.createdAt.replace("T", " "), l.name, l.phone, l.email ?? "", estate[d?.estate ?? l.estate], BUDGETS.find((b) => b.key === l.budget)?.label ?? "", TIMELINES.find((t) => t.key === l.timeline)?.label ?? "", PAYMENTS.find((p) => p.key === l.payment)?.label ?? "", SOURCE_LABEL[l.source], l.score, l.grade, name[l.agentId ?? ""] ?? "", d ? STAGE_LABEL[d.stage as Stage] : "", d?.amount ?? 0, d?.lostReason ?? ""])]} />} />
      <Suspense><LeadFilters agents={agents.filter((a) => a.role === "agent").map((a) => ({ value: a.id, label: a.name }))} estates={ESTATES.map((e) => ({ value: e.slug, label: e.name }))} showAgent={v.role !== "agent"} /></Suspense>

      <div className="hidden overflow-hidden rounded-3xl border border-line bg-white md:block" data-tour="leads">
        <table className="w-full text-left text-sm">
          <thead className="bg-plum-800 text-xs uppercase tracking-wider text-plum-100"><tr><th className="p-3 pl-5">Buyer</th><th className="p-3">Estate</th><th className="p-3">Score</th><th className="p-3">Stage</th><th className="p-3">Source</th>{v.role !== "agent" && <th className="p-3">Agent</th>}<th className="p-3 pr-5">Received</th></tr></thead>
          <tbody>
            {rows.map(({ l, d }) => (
              <tr key={`${l.id}-${d?.id}`} className="group border-t border-line hover:bg-plum-50/50">
                <td className="p-3 pl-5"><Link href={`/console/leads/${l.id}`} className="block"><b className="group-hover:text-plum-700 group-hover:underline">{l.name}</b><span className="block text-muted">{prettyPhone(l.phone)}</span></Link></td>
                <td className="p-3">{estate[d?.estate ?? l.estate]}<span className="block text-muted">{d ? nairaShort(d.amount) : ""}</span></td>
                <td className="p-3"><GradePill grade={l.grade} score={l.score} /></td>
                <td className="p-3">{d ? <StagePill stage={d.stage} label={STAGE_LABEL[d.stage as Stage]} /> : "-"}</td>
                <td className="p-3 text-muted">{SOURCE_LABEL[l.source]}</td>
                {v.role !== "agent" && <td className="p-3"><span className="flex items-center gap-2"><Avatar name={name[l.agentId ?? ""] ?? "?"} size={24} />{name[l.agentId ?? ""]?.split(" ")[0]}</span></td>}
                <td className="whitespace-nowrap p-3 pr-5 text-muted">{fmtWhen(l.createdAt, now)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="p-10 text-center text-muted">No leads match these filters.</p>}
      </div>

      <ul className="flex flex-col gap-2 md:hidden">
        {rows.map(({ l, d }) => (
          <li key={`${l.id}-${d?.id}`}>
            <Link href={`/console/leads/${l.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2"><b className="truncate">{l.name}</b><GradePill grade={l.grade} score={l.score} /></p>
                <p className="mt-1 truncate text-sm text-muted">{estate[d?.estate ?? l.estate]} · {fmtWhen(l.createdAt, now)}</p>
                {d && <p className="mt-1.5"><StagePill stage={d.stage} label={STAGE_LABEL[d.stage as Stage]} /></p>}
              </div>
              <ChevronRight size={18} className="text-muted" />
            </Link>
          </li>
        ))}
        {!rows.length && <li className="rounded-2xl bg-white p-8 text-center text-muted">No leads match these filters.</li>}
      </ul>
    </div>
  );
}
