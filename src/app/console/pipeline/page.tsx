import Link from "next/link";
import { Board, type BoardDeal } from "@/components/console/Board";
import { PageHead } from "@/components/console/ui";
import { agentsList, getPipeline } from "@/lib/console-data";
import { ESTATES } from "@/lib/estates-data";
import { nairaShort } from "@/lib/money";
import { STAGES, type Stage } from "@/lib/options";
import { getNow } from "@/lib/settings";
import { fmtDay } from "@/lib/time";
import { canAct, getViewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pipeline" };

export default async function Pipeline({ searchParams }: { searchParams: Promise<{ estate?: string }> }) {
  const { estate } = await searchParams;
  const [v, now, agents] = await Promise.all([getViewer(), getNow(), agentsList()]);
  const rows = await getPipeline(v, now, estate);
  const name = Object.fromEntries(agents.map((a) => [a.id, a.name]));
  const deals: BoardDeal[] = rows.map((r) => ({ id: r.d.id, leadId: r.d.leadId, name: r.name, estate: r.d.estate, stage: r.d.stage as Stage, amount: r.d.amount, grade: r.grade, score: r.score, agent: name[r.agentId ?? ""] ?? "?", since: fmtDay(r.d.stageChangedAt) }));
  const open = deals.filter((d) => d.stage !== "won" && d.stage !== "lost");
  const weighted = open.reduce((s, d) => s + d.amount * (STAGES.find((x) => x.key === d.stage)?.prob ?? 0), 0);
  const won = deals.filter((d) => d.stage === "won").reduce((s, d) => s + d.amount, 0);
  return (
    <div className="flex flex-col gap-5">
      <PageHead eyebrow={v.role === "agent" ? "Your deals" : "All deals"} title="Pipeline" sub={canAct(v) ? "Drag a deal to move it. On a phone, use Move to. Every move is logged and sent to HubSpot." : "Every open deal by stage."}
        action={
          <div className="grid grid-cols-3 gap-2 text-sm">
            {[[nairaShort(open.reduce((s, d) => s + d.amount, 0)), "open"], [nairaShort(weighted), "forecast"], [nairaShort(won), "won, 30 days"]].map(([a, b]) => (
              <div key={b} className="rounded-2xl border border-line bg-white px-3 py-2"><p className="display text-xl font-semibold text-plum-800">{a}</p><p className="text-xs text-muted">{b}</p></div>
            ))}
          </div>
        } />
      <nav className="flex gap-2 overflow-x-auto" aria-label="Filter by estate">
        {[{ slug: "", name: "All estates" }, ...ESTATES].map((e) => (
          <Link key={e.slug} href={e.slug ? `/console/pipeline?estate=${e.slug}` : "/console/pipeline"} className={`min-h-10 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${(estate ?? "") === e.slug ? "border-plum-800 bg-plum-800 text-white" : "border-line bg-white hover:border-plum-300"}`}>{e.name}</Link>
        ))}
      </nav>
      <Board deals={deals} canAct={canAct(v)} estateName={Object.fromEntries(ESTATES.map((e) => [e.slug, e.name]))} />
    </div>
  );
}
