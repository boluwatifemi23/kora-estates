"use client";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Clock, FastForward, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { moveClock, resetDemo } from "@/lib/console-actions";

export function DemoClock({ clock, compact = false }: { clock: string; compact?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState("");
  const [toast, setToast] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 7000); return () => clearTimeout(t); }, [toast]);
  const go = (key: string, fn: () => Promise<{ ok: boolean; message?: string }>) => { setBusy(key); start(async () => { const r = await fn(); setToast(r.message ?? ""); setBusy(""); setConfirm(false); router.refresh(); }); };
  const btn = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-bold transition disabled:opacity-50";

  const body = compact ? (
    <div className="flex items-center gap-1" data-tour="clock">
      <span className="hidden whitespace-nowrap rounded-full bg-plum-50 px-3 py-1.5 text-xs font-semibold text-plum-800 sm:inline">{clock}</span>
      <button disabled={pending} onClick={() => go("h", () => moveClock(1))} aria-label="Move the demo clock forward one working hour" className={`${btn} min-h-9 bg-lime-400 px-2.5 text-plum-950`}>{busy === "h" ? <Loader2 size={14} className="animate-spin" /> : <FastForward size={14} />}1h</button>
      <button disabled={pending} onClick={() => go("d", () => moveClock(10))} aria-label="Move the demo clock forward one working day" className={`${btn} min-h-9 bg-plum-800 px-2.5 text-white`}>{busy === "d" ? <Loader2 size={14} className="animate-spin" /> : <FastForward size={14} />}1d</button>
    </div>
  ) : (
    <div className="rounded-2xl bg-white/5 p-3" data-tour="clock">
      <p className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-plum-300"><Clock size={12} />Demo clock</p>
      <p className="mt-1 font-semibold text-white">{clock}</p>
      <div className="mt-3 grid grid-cols-2 gap-1.5">
        <button disabled={pending} onClick={() => go("h", () => moveClock(1))} className={`${btn} bg-lime-400 text-plum-950 hover:bg-lime-300`}>{busy === "h" ? <Loader2 size={14} className="animate-spin" /> : <FastForward size={14} />}+1 hour</button>
        <button disabled={pending} onClick={() => go("d", () => moveClock(10))} className={`${btn} bg-white/10 text-white hover:bg-white/15`}>{busy === "d" ? <Loader2 size={14} className="animate-spin" /> : <FastForward size={14} />}+1 day</button>
      </div>
      {!confirm ? (
        <button onClick={() => setConfirm(true)} className="mt-2 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-plum-300 hover:bg-white/5 hover:text-white"><RotateCcw size={12} />Reset demo</button>
      ) : (
        <div className="mt-2 rounded-xl bg-white/10 p-2 text-xs text-plum-100">
          Put every lead, deal and message back to the start?
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <button disabled={pending} onClick={() => go("r", resetDemo)} className={`${btn} min-h-9 bg-lime-400 text-xs text-plum-950`}>{busy === "r" ? <Loader2 size={12} className="animate-spin" /> : null}Reset</button>
            <button onClick={() => setConfirm(false)} className={`${btn} min-h-9 bg-white/10 text-xs text-white`}>Cancel</button>
          </div>
        </div>
      )}
      <p className="mt-2 text-[11px] leading-snug text-plum-300">Working time only: Mon to Sat, 8am to 6pm. Moving the clock runs every rule that falls due.</p>
    </div>
  );

  return (
    <>
      {body}
      {mounted && createPortal(
        <AnimatePresence>
          {toast && (
            <motion.div role="status" initial={{ opacity: 0, y: 20, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20 }}
              className="fixed bottom-24 left-1/2 z-[70] flex w-[min(92vw,520px)] -translate-x-1/2 items-start gap-3 rounded-2xl bg-plum-950 p-4 text-sm text-white shadow-2xl lg:bottom-6 lg:left-[calc(50%+8rem)]">
              <Sparkles size={18} className="mt-0.5 shrink-0 text-lime-400" />
              <span className="flex-1">{toast}</span>
              <button onClick={() => setToast("")} className="text-plum-300 hover:text-white" aria-label="Dismiss">✕</button>
            </motion.div>
          )}
        </AnimatePresence>, document.body)}
    </>
  );
}
