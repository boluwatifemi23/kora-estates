"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, RefreshCw, RotateCcw, Trash2, UploadCloud } from "lucide-react";
import { clearHubSpot, pushDemoSample, retryFailed, syncNow } from "@/lib/hubspot-actions";

type R = { ok: boolean; message: string };

export function SyncButtons({ connected, failed }: { connected: boolean; failed: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<R | null>(null);
  const [confirm, setConfirm] = useState(false);
  const run = (key: string, fn: () => Promise<R>) => {
    setBusy(key);
    start(async () => {
      const r = await fn();
      setMsg(r);
      setBusy("");
      router.refresh();
    });
  };
  const btn = "inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition disabled:opacity-50";
  const icon = (key: string, I: typeof RefreshCw) => (busy === key ? <Loader2 size={16} className="animate-spin" /> : <I size={16} />);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <button disabled={pending || !connected} onClick={() => run("sync", syncNow)} className={clsx(btn, "bg-lime-400 text-plum-950 hover:bg-lime-300")}>{icon("sync", RefreshCw)}Sync now</button>
        <button disabled={pending || !connected} onClick={() => run("push", pushDemoSample)} className={clsx(btn, "border border-line bg-white text-ink hover:border-plum-300")}>{icon("push", UploadCloud)}Send 25 demo buyers</button>
        <button disabled={pending || failed === 0} onClick={() => run("retry", retryFailed)} className={clsx(btn, "border border-line bg-white text-ink hover:border-plum-300")}>{icon("retry", RotateCcw)}Retry {failed || ""} not sent</button>
        {!confirm ? (
          <button disabled={pending || !connected} onClick={() => setConfirm(true)} className={clsx(btn, connected ? "text-red-300 hover:bg-white/10" : "text-danger hover:bg-red-50")}><Trash2 size={16} />Remove Kora records from HubSpot</button>
        ) : (
          <span className="inline-flex flex-wrap items-center gap-2 rounded-2xl bg-red-50 py-1 pl-4 pr-1 text-sm text-red-900">
            Remove every contact and deal Kora created?
            <button onClick={() => { setConfirm(false); run("clear", clearHubSpot); }} className={clsx(btn, "min-h-9 bg-danger text-white")}>Yes, remove</button>
            <button onClick={() => setConfirm(false)} className={clsx(btn, "min-h-9 bg-white text-ink")}>Cancel</button>
          </span>
        )}
      </div>
      <AnimatePresence>
        {msg && (
          <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status" className={clsx("rounded-xl px-4 py-3 text-sm font-medium", msg.ok ? "bg-lime-100 text-plum-900" : "bg-red-50 text-danger")}>{msg.message}</motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
