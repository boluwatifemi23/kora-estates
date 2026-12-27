"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CalendarPlus, Check, MessageCircle, NotebookPen, Phone, Shuffle } from "lucide-react";
import { addNote, bookInspection, logCall, logWhatsApp, reassign } from "@/lib/console-actions";
import { CALL_OUTCOMES, WA_TEMPLATES, waLink, type TemplateCtx } from "@/lib/templates";
import { fmtDay, fmtTime } from "@/lib/time";

type R = { ok: boolean; message?: string };
type Tab = "call" | "whatsapp" | "note" | "inspect" | "reassign";

export function LeadActions({ leadId, phone, ctx, slots, agents, currentAgent, canAct, isManager }: {
  leadId: number; phone: string; ctx: TemplateCtx; slots: { at: string; left: number }[]; agents: { id: string; name: string }[]; currentAgent: string | null; canAct: boolean; isManager: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("call");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<R | null>(null);
  const [outcome, setOutcome] = useState("");
  const [text, setText] = useState("");
  const [slot, setSlot] = useState("");
  const [guests, setGuests] = useState(1);
  const [to, setTo] = useState("");
  const run = (fn: () => Promise<R>, after?: () => void) => start(async () => { const r = await fn(); setMsg(r.message ? r : { ok: r.ok, message: r.ok ? "Saved." : r.message }); if (r.ok) { after?.(); router.refresh(); } });

  if (!canAct) return <div className="rounded-3xl border border-line bg-white p-5 text-sm text-muted">You're viewing as Marketing, so you can see this lead but not change it. Switch to Zainab or an agent in "Viewing as" to try the actions.</div>;

  const tabs: { k: Tab; label: string; icon: typeof Phone }[] = [
    { k: "call", label: "Call", icon: Phone }, { k: "whatsapp", label: "WhatsApp", icon: MessageCircle }, { k: "inspect", label: "Inspection", icon: CalendarPlus }, { k: "note", label: "Note", icon: NotebookPen },
    ...(isManager ? [{ k: "reassign" as Tab, label: "Reassign", icon: Shuffle }] : []),
  ];
  const chip = (on: boolean) => clsx("min-h-11 rounded-xl border px-3 text-left text-sm font-semibold transition", on ? "border-plum-800 bg-plum-800 text-white" : "border-line bg-white hover:border-plum-300");
  const primary = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-lime-400 px-6 font-bold text-plum-950 transition hover:bg-lime-300 disabled:opacity-50";

  return (
    <section className="min-w-0 rounded-3xl border border-line bg-white" aria-label="Actions" data-tour="actions">
      <div className="flex gap-1 overflow-x-auto border-b border-line p-2" role="tablist">
        {tabs.map((t) => (
          <button key={t.k} role="tab" aria-selected={tab === t.k} onClick={() => { setTab(t.k); setMsg(null); }} className={clsx("relative flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-semibold", tab === t.k ? "text-plum-950" : "text-muted hover:text-ink")}>
            {tab === t.k && <motion.span layoutId="act-tab" className="absolute inset-0 rounded-xl bg-lime-400" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <t.icon size={16} className="relative" /><span className="relative">{t.label}</span>
          </button>
        ))}
      </div>
      <div className="p-5">
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }} className="flex flex-col gap-4">
            {tab === "call" && (<>
              <a href={`tel:${phone}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-plum-800 font-bold text-white hover:bg-plum-700"><Phone size={18} />Call {ctx.first}</a>
              <p className="text-sm font-semibold">How did it go?</p>
              <div className="grid gap-2 sm:grid-cols-2">{CALL_OUTCOMES.map((o) => <button key={o.key} onClick={() => setOutcome(o.key)} aria-pressed={outcome === o.key} className={chip(outcome === o.key)}>{o.label}</button>)}</div>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder="What did they say? (optional)" className="rounded-xl border border-line p-3 text-sm outline-none focus:border-plum-400" />
              <button disabled={!outcome || pending} onClick={() => run(() => logCall(leadId, outcome, text), () => { setOutcome(""); setText(""); })} className={primary}><Check size={18} />Log the call</button>
            </>)}
            {tab === "whatsapp" && (<>
              <p className="text-sm text-muted">Pick a message. It opens WhatsApp on your phone or computer with the text ready, and the timeline records that you sent it.</p>
              <ul className="flex flex-col gap-2">
                {WA_TEMPLATES.map((t) => (
                  <li key={t.key}>
                    <a href={waLink(phone, t.text(ctx))} target="_blank" rel="noreferrer" onClick={() => run(() => logWhatsApp(leadId, t.key))} className="group block rounded-2xl border border-line p-3 transition hover:border-lime-500 hover:bg-lime-50">
                      <span className="flex items-center justify-between gap-2"><b className="text-sm">{t.label}</b><MessageCircle size={16} className="text-lime-700" /></span>
                      <span className="mt-1 block text-sm text-muted">{t.text(ctx)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </>)}
            {tab === "inspect" && (<>
              <p className="text-sm text-muted">Book {ctx.first} on a site inspection. The deal moves to Inspection booked.</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {slots.map((s) => <button key={s.at} onClick={() => setSlot(s.at)} aria-pressed={slot === s.at} className={clsx(chip(slot === s.at), slot === s.at && "!border-lime-400 !bg-lime-400 !text-plum-950")}><span className="block">{fmtDay(s.at)}, {fmtTime(s.at)}</span><span className="text-xs font-normal opacity-75">{s.left} left</span></button>)}
              </div>
              <label className="flex items-center gap-3 text-sm">People coming
                <select value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="min-h-10 rounded-xl border border-line px-2">{[1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select>
              </label>
              <button disabled={!slot || pending} onClick={() => run(() => bookInspection(leadId, slot, guests), () => setSlot(""))} className={primary}><CalendarPlus size={18} />Book the inspection</button>
            </>)}
            {tab === "note" && (<>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder="e.g. Wants a corner plot; husband decides; call after 5pm" className="rounded-xl border border-line p-3 text-sm outline-none focus:border-plum-400" />
              <button disabled={text.trim().length < 2 || pending} onClick={() => run(() => addNote(leadId, text), () => setText(""))} className={primary}><NotebookPen size={18} />Add note</button>
            </>)}
            {tab === "reassign" && (<>
              <p className="text-sm text-muted">Move this buyer to another agent. Their timeline and timers go with them.</p>
              <div className="grid gap-2 sm:grid-cols-2">{agents.filter((a) => a.id !== currentAgent).map((a) => <button key={a.id} onClick={() => setTo(a.id)} aria-pressed={to === a.id} className={chip(to === a.id)}>{a.name}</button>)}</div>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Reason, e.g. Kunle is on leave" className="min-h-11 rounded-xl border border-line px-3 text-sm outline-none focus:border-plum-400" />
              <button disabled={!to || text.trim().length < 3 || pending} onClick={() => run(() => reassign(leadId, to, text), () => { setTo(""); setText(""); })} className={primary}><Shuffle size={18} />Reassign</button>
            </>)}
          </motion.div>
        </AnimatePresence>
        <AnimatePresence>{msg?.message && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="status" className={clsx("mt-4 rounded-xl px-4 py-3 text-sm font-medium", msg.ok ? "bg-lime-100 text-plum-900" : "bg-red-50 text-danger")}>{msg.message}</motion.p>}</AnimatePresence>
      </div>
    </section>
  );
}
