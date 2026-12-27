"use client";
import clsx from "clsx";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { GripVertical, X } from "lucide-react";
import { moveStage } from "@/lib/console-actions";
import { nairaShort } from "@/lib/money";
import { LOST_REASONS, STAGES, type Stage } from "@/lib/options";
import { Avatar, GradePill } from "./ui";

export type BoardDeal = { id: number; leadId: number; name: string; estate: string; stage: Stage; amount: number; grade: string; score: number; agent: string; since: string };
const COLS = STAGES.filter((s) => s.key !== "lost");

export function Board({ deals: initial, canAct, estateName }: { deals: BoardDeal[]; canAct: boolean; estateName: Record<string, string> }) {
  const router = useRouter();
  const [deals, setDeals] = useState(initial);
  const [over, setOver] = useState<Stage | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [askLost, setAskLost] = useState<BoardDeal | null>(null);
  const [err, setErr] = useState("");
  const [, start] = useTransition();
  useEffect(() => setDeals(initial), [initial]);

  const move = (d: BoardDeal, stage: Stage, reason?: string) => {
    if (d.stage === stage) return;
    if (stage === "lost" && !reason) { setAskLost(d); return; }
    const before = deals;
    setDeals((xs) => [{ ...d, stage }, ...xs.filter((x) => x.id !== d.id)]);
    setAskLost(null);
    start(async () => {
      const r = await moveStage(d.id, stage, reason);
      if (!r.ok) { setDeals(before); setErr(r.message ?? "Couldn't move it."); } else { setErr(""); router.refresh(); }
    });
  };
  const drop = (stage: Stage) => (e: React.DragEvent) => {
    e.preventDefault(); setOver(null);
    const d = deals.find((x) => x.id === Number(e.dataTransfer.getData("text/plain")));
    if (d) move(d, stage);
  };
  const lostCount = deals.filter((d) => d.stage === "lost").length;

  return (
    <div className="flex flex-col gap-3" data-tour="board">
      {err && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger">{err}</p>}
      <LayoutGroup>
        <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
          {COLS.map((col) => {
            const list = deals.filter((d) => d.stage === col.key);
            const total = list.reduce((s, d) => s + d.amount, 0);
            return (
              <section key={col.key} aria-label={col.label} onDragOver={(e) => { if (canAct) { e.preventDefault(); setOver(col.key); } }} onDragLeave={() => setOver(null)} onDrop={drop(col.key)}
                className={clsx("flex w-[82vw] max-w-[300px] shrink-0 snap-start flex-col rounded-3xl p-2 transition sm:w-72", over === col.key ? "bg-lime-100 ring-2 ring-lime-400" : col.key === "won" ? "bg-lime-50" : "bg-plum-50/70")}>
                <header className="flex items-start justify-between gap-2 px-2 pb-2 pt-1">
                  <div><h2 className="font-bold text-plum-800">{col.label}</h2><p className="text-xs text-muted">{nairaShort(total)} · {Math.round(col.prob * 100)}% likely</p></div>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-plum-800">{list.length}</span>
                </header>
                <ul className="flex min-h-24 flex-col gap-2">
                  <AnimatePresence initial={false}>
                    {list.slice(0, 40).map((d) => (
                      <motion.li key={d.id} layout layoutId={`deal-${d.id}`} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: dragging === d.id ? 0.4 : 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: "spring", stiffness: 500, damping: 38 }}>
                        <div draggable={canAct} onDragStart={(e) => { const ev = e as unknown as React.DragEvent; ev.dataTransfer.setData("text/plain", String(d.id)); setDragging(d.id); }} onDragEnd={() => setDragging(null)}
                          className={clsx("group rounded-2xl border border-line bg-white p-3 shadow-sm transition hover:border-plum-300 hover:shadow-md", canAct && "cursor-grab active:cursor-grabbing")}>
                          <div className="flex items-start justify-between gap-2">
                            <Link href={`/console/leads/${d.leadId}`} draggable={false} className="min-w-0 font-semibold hover:text-plum-700 hover:underline"><span className="block truncate">{d.name}</span></Link>
                            {canAct && <GripVertical size={16} className="mt-0.5 hidden shrink-0 text-muted sm:block" />}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-muted">{estateName[d.estate]} · since {d.since}</p>
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <span className="display text-lg font-semibold">{nairaShort(d.amount)}</span>
                            <span className="flex items-center gap-1.5"><GradePill grade={d.grade} /><Avatar name={d.agent} size={22} /></span>
                          </div>
                          {canAct && (
                            <label className="mt-2 flex items-center gap-2 text-xs sm:hidden">
                              <span className="text-muted">Move to</span>
                              <select value={d.stage} onChange={(e) => move(d, e.target.value as Stage)} className="min-h-9 flex-1 rounded-lg border border-line bg-white px-2">
                                {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                              </select>
                            </label>
                          )}
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                  {list.length > 40 && <li className="px-2 text-xs text-muted">+{list.length - 40} more. Filter by estate to see them.</li>}
                  {!list.length && <li className="grid min-h-20 place-items-center rounded-2xl border border-dashed border-plum-200 text-xs text-muted">{canAct ? "Drop a deal here" : "Empty"}</li>}
                </ul>
              </section>
            );
          })}
          <section aria-label="Lost" onDragOver={(e) => { if (canAct) { e.preventDefault(); setOver("lost"); } }} onDragLeave={() => setOver(null)} onDrop={drop("lost")}
            className={clsx("flex w-48 shrink-0 snap-start flex-col items-center justify-center gap-1 rounded-3xl border-2 border-dashed p-4 text-center transition", over === "lost" ? "border-danger bg-red-50" : "border-line")}>
            <X className="text-muted" />
            <p className="font-bold text-muted">Lost</p>
            <p className="text-xs text-muted">{lostCount} in the last 30 days{canAct ? ". Drop here to close a deal." : ""}</p>
          </section>
        </div>
      </LayoutGroup>

      <AnimatePresence>
        {askLost && (
          <motion.div className="fixed inset-0 z-50 grid place-items-end bg-plum-950/50 p-4 sm:place-items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setAskLost(null)}>
            <motion.div role="dialog" aria-modal="true" aria-labelledby="lost-title" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
              <h2 id="lost-title" className="display text-2xl font-semibold text-plum-800">Why was {askLost.name.split(" ")[0]}'s deal lost?</h2>
              <p className="mt-1 text-sm text-muted">The reason goes into the report and into HubSpot.</p>
              <div className="mt-4 grid grid-cols-2 gap-2">{LOST_REASONS.map((r) => <button key={r} onClick={() => move(askLost, "lost", r)} className="min-h-11 rounded-xl border border-line px-3 text-sm font-semibold hover:border-danger hover:text-danger">{r}</button>)}</div>
              <button onClick={() => setAskLost(null)} className="mt-4 min-h-11 w-full rounded-xl text-sm font-semibold text-muted hover:bg-stone-100">Cancel</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
