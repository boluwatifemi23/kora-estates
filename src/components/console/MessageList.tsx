"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Mail, MessageCircle, X } from "lucide-react";

export type Msg = { id: number; leadId: number; leadName: string; channel: "email" | "whatsapp"; template: string; label: string; subject: string; body: string; to: string; status: string; when: string };
const PILL: Record<string, string> = { sent: "bg-lime-400 text-plum-950", shown: "bg-plum-100 text-plum-800", held: "bg-stone-100 text-muted", failed: "bg-red-100 text-red-800" };
const PILL_LABEL: Record<string, string> = { sent: "Delivered", shown: "Shown here", held: "Not sent", failed: "Failed" };

export function MessageList({ items, showLead = true }: { items: Msg[]; showLead?: boolean }) {
  const [open, setOpen] = useState<Msg | null>(null);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  if (!items.length) return <p className="rounded-3xl border border-dashed border-line bg-white p-8 text-center text-muted">No messages yet.</p>;
  return (
    <>
      <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-white">
        {items.map((m) => (
          <li key={m.id}>
            <button onClick={() => setOpen(m)} className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-plum-50/60">
              <span className={clsx("grid h-10 w-10 shrink-0 place-items-center rounded-xl", m.channel === "email" ? "bg-plum-50 text-plum-700" : "bg-lime-100 text-lime-700")}>{m.channel === "email" ? <Mail size={18} /> : <MessageCircle size={18} />}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{m.channel === "email" ? m.subject : m.body}</span>
                <span className="block truncate text-sm text-muted">{m.label} · to {showLead ? m.leadName : m.to}{m.template.startsWith("agent-") ? " (staff)" : ""} · {m.when}</span>
              </span>
              <span className={clsx("shrink-0 rounded-full px-2.5 py-1 text-xs font-bold", PILL[m.status])}>{PILL_LABEL[m.status]}</span>
            </button>
          </li>
        ))}
      </ul>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[60] flex justify-end">
            <motion.div className="absolute inset-0 bg-plum-950/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(null)} />
            <motion.aside role="dialog" aria-modal="true" aria-label={open.subject || "WhatsApp message"} initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 320, damping: 34 }} className="relative flex h-full w-full max-w-xl flex-col bg-mist">
              <header className="flex items-start justify-between gap-3 border-b border-line bg-white p-5">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-lime-700">{open.label}</p>
                  <h2 className="mt-1 truncate font-bold">{open.subject || "WhatsApp message"}</h2>
                  <p className="mt-1 text-sm text-muted">To {open.to} · {open.when} · <span className={clsx("rounded-full px-2 py-0.5 text-xs font-bold", PILL[open.status])}>{PILL_LABEL[open.status]}</span></p>
                  {showLead && <Link href={`/console/leads/${open.leadId}`} className="mt-1 inline-block text-sm font-semibold text-plum-700 hover:underline">Open {open.leadName}</Link>}
                </div>
                <button onClick={() => setOpen(null)} aria-label="Close" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl hover:bg-plum-50"><X size={18} /></button>
              </header>
              <div className="flex-1 overflow-y-auto p-4">
                {open.channel === "email" ? (
                  <iframe title="Email preview" srcDoc={open.body} sandbox="" className="h-full min-h-[560px] w-full rounded-2xl border border-line bg-white" />
                ) : (
                  <div className="rounded-3xl bg-[#e9e2d6] p-5">
                    <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-[#d9fdd3] p-3 text-[15px] leading-relaxed shadow-sm">{open.body}<span className="mt-1 block text-right text-[11px] text-muted">{open.when.split(", ").pop()}</span></div>
                    <p className="mt-4 text-center text-xs text-muted">Automatic WhatsApp needs the WhatsApp Business API, so in this demo it is shown here, not sent.</p>
                  </div>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
