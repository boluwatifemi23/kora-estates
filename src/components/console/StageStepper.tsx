"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, X } from "lucide-react";
import { markInspection, moveStage } from "@/lib/console-actions";
import { LOST_REASONS, STAGES, type Stage } from "@/lib/options";

const FLOW = STAGES.filter((s) => s.key !== "lost");

export function StageStepper({ dealId, stage, canAct, lostReason }: { dealId: number; stage: Stage; canAct: boolean; lostReason: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [lost, setLost] = useState(false);
  const [err, setErr] = useState("");
  const idx = FLOW.findIndex((s) => s.key === stage);
  const go = (s: Stage, reason?: string) => start(async () => { const r = await moveStage(dealId, s, reason); if (!r.ok) setErr(r.message ?? ""); else { setErr(""); setLost(false); router.refresh(); } });

  return (
    <div>
      <ol className="flex gap-1" aria-label="Deal stage">
        {FLOW.map((s, i) => {
          const done = stage !== "lost" && i <= idx;
          return (
            <li key={s.key} className="flex-1">
              <button disabled={!canAct || pending || s.key === stage} onClick={() => go(s.key)} title={canAct ? `Move to ${s.label}` : s.label} aria-current={s.key === stage ? "step" : undefined}
                className={clsx("group relative h-2.5 w-full overflow-hidden rounded-full transition", done ? "bg-plum-800" : "bg-plum-100", canAct && s.key !== stage && "hover:bg-lime-400")}>
                {s.key === stage && <motion.span layoutId={`stage-${dealId}`} className="absolute inset-0 bg-lime-400" />}
              </button>
              <span className={clsx("mt-1.5 hidden text-[11px] sm:block", s.key === stage ? "font-bold text-plum-800" : "text-muted")}>{s.label}</span>
            </li>
          );
        })}
      </ol>
      {stage === "lost" && <p className="mt-3 rounded-xl bg-stone-100 px-3 py-2 text-sm text-muted">Closed as lost: {lostReason}</p>}
      {canAct && stage !== "lost" && stage !== "won" && (
        <div className="mt-4 flex flex-wrap gap-2">
          {idx < FLOW.length - 1 && <button disabled={pending} onClick={() => go(FLOW[idx + 1].key)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-plum-800 px-4 text-sm font-bold text-white hover:bg-plum-700"><Check size={16} />Move to {FLOW[idx + 1].label}</button>}
          <button onClick={() => setLost(!lost)} className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-muted hover:bg-stone-100"><X size={16} />Close as lost</button>
        </div>
      )}
      <AnimatePresence>
        {lost && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <p className="mt-4 text-sm font-semibold">Why was it lost?</p>
            <div className="mt-2 flex flex-wrap gap-2">{LOST_REASONS.map((r) => <button key={r} disabled={pending} onClick={() => go("lost", r)} className="min-h-10 rounded-full border border-line px-3 text-sm font-semibold hover:border-danger hover:text-danger">{r}</button>)}</div>
          </motion.div>
        )}
      </AnimatePresence>
      {err && <p className="mt-3 text-sm text-danger" role="alert">{err}</p>}
    </div>
  );
}

export function MarkInspection({ id }: { id: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const go = (s: "attended" | "noshow") => start(async () => { await markInspection(id, s); router.refresh(); });
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button disabled={pending} onClick={() => go("attended")} className="min-h-10 rounded-full bg-lime-400 px-4 text-sm font-bold text-plum-950">They came</button>
      <button disabled={pending} onClick={() => go("noshow")} className="min-h-10 rounded-full border border-line bg-white px-4 text-sm font-semibold">They didn't come</button>
    </div>
  );
}
