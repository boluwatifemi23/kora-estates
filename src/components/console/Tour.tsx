"use client";
import { AnimatePresence, motion } from "motion/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Compass, X } from "lucide-react";
import { setViewAs } from "@/lib/console-actions";
import type { Role } from "@/lib/personas";

type Step = { path: string; sel: string; title: string; body: string };
const steps = (leadId: number): Step[] => [
  { path: "/console", sel: "now", title: "Start each day here", body: "Today lists what Zainab's team must do now. Red times mean a buyer has waited past the first-call limit: one hour for Hot leads, four for Warm." },
  { path: "/console", sel: "clock", title: "Move time forward", body: "The demo has its own clock. Press +1 hour or +1 day to see reminders go out, slow leads move to another agent, and emails send on schedule. Sundays and public holidays are skipped." },
  { path: `/console/leads/${leadId}`, sel: "actions", title: "Work a lead", body: "Log a call, send a WhatsApp from a template, book an inspection or move the lead to someone else. Logging the first call stops the timer and moves the deal to Contacted." },
  { path: "/console/pipeline", sel: "board", title: "Drag deals through the pipeline", body: "Seven stages from New enquiry to Deposit paid. Moving a card here updates HubSpot. Closing as lost asks for a reason, which feeds the dashboard." },
  { path: "/console/messages", sel: "messages", title: "Every message in one place", body: "Emails to buyers, WhatsApp messages and alerts to staff. Real emails only go to the owner's own address; the rest are shown here so nothing reaches a stranger." },
  { path: "/console/dashboard", sel: "kpis", title: "See what's working", body: "Enquiries, conversion, speed to first call, no-shows and a forecast weighted by stage. Every table exports to Excel." },
  { path: "/console/settings", sel: "rules", title: "Change the rules without a developer", body: "The manager sets time limits, scoring points, who gets new leads and the wording of every email. Each change is written to the audit log." },
  { path: "/console/hubspot", sel: "hubspot", title: "HubSpot stays in step", body: "Contacts and deals sync to HubSpot's free CRM. Failed sends retry on their own, and changes made inside HubSpot are read back." },
  { path: "/console", sel: "viewas", title: "Try it as someone else", body: "Switch to Kunle or Ifeoma to see an agent's view, where they only see their own leads, or to Tobi in Marketing, who can look but not change anything. The demo resets every night." },
];

const visible = (sel: string) => Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${sel}"]`)).find((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden");

export function Tour({ role, leadId }: { role: Role; leadId: number }) {
  const params = useSearchParams();
  const path = usePathname();
  const router = useRouter();
  const raw = params.get("tour");
  const list = steps(leadId);
  const i = raw === null ? -1 : Math.min(Math.max(0, Number(raw) || 0), list.length - 1);
  const step = i >= 0 ? list[i] : null;
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [vw, setVw] = useState(1200);
  const [vh, setVh] = useState(800);
  const card = useRef<HTMLDivElement>(null);

  // the tour shows the manager's view
  useEffect(() => { if (step && role !== "manager") setViewAs("zainab").then(() => router.refresh()); }, [step, role, router]);
  useEffect(() => { if (step && path !== step.path) router.push(`${step.path}?tour=${i}`, { scroll: false }); }, [step, path, i, router]);

  const measure = useCallback(() => {
    setVw(window.innerWidth); setVh(window.innerHeight);
    const el = step && path === step.path ? visible(step.sel) : undefined;
    setRect(el ? el.getBoundingClientRect() : null);
  }, [step, path]);

  useLayoutEffect(() => {
    if (!step || path !== step.path) return;
    let tries = 0;
    const find = () => {
      const el = visible(step.sel);
      if (!el && tries++ < 30) return void (timer = window.setTimeout(find, 100));
      if (el) { const r = el.getBoundingClientRect(); if (r.top < 72 || r.bottom > window.innerHeight - 80) el.scrollIntoView({ block: r.height > window.innerHeight * 0.6 ? "start" : "center", behavior: "instant" as ScrollBehavior }); }
      measure();
      card.current?.focus();
    };
    let timer = window.setTimeout(find, 60);
    window.addEventListener("resize", measure); window.addEventListener("scroll", measure, true);
    return () => { clearTimeout(timer); window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure, true); };
  }, [step, path, measure]);

  const go = (n: number) => { setRect(null); router.push(`${list[n].path}?tour=${n}`, { scroll: false }); };
  const end = useCallback(() => { try { localStorage.setItem("kora_toured", "1"); } catch {} router.replace(path, { scroll: false }); }, [path, router]);
  useEffect(() => {
    if (!step) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") end(); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [step, end]);

  if (!step) return null;
  const pad = 8;
  const phone = vw < 640;
  const r = rect && { top: Math.max(rect.top - pad, 4), left: Math.max(rect.left - pad, 4), width: Math.min(rect.width + pad * 2, vw - 8), height: Math.min(rect.height + pad * 2, vh - Math.max(rect.top - pad, 4) - 4) };
  // place the card under the spotlight, above it, or docked at the bottom
  const W = 360, Hc = 230;
  let pos: React.CSSProperties = phone ? { left: 12, right: 12, bottom: 84 } : { right: 24, bottom: 24, width: W };
  if (r && !phone) {
    const left = Math.min(Math.max(r.left, 16), vw - W - 16);
    if (r.top + r.height + Hc + 16 < vh) pos = { top: r.top + r.height + 12, left, width: W };
    else if (r.top - Hc - 16 > 0) pos = { top: r.top - Hc - 12, left, width: W };
    else if (r.left + r.width + W + 24 < vw) pos = { top: Math.min(Math.max(r.top, 80), vh - Hc - 16), left: r.left + r.width + 12, width: W };
    else if (r.left - W - 24 > 0) pos = { top: Math.min(Math.max(r.top, 80), vh - Hc - 16), left: r.left - W - 12, width: W };
  }

  return (
    <div className="fixed inset-0 z-[60]" aria-live="polite">
      <div className="absolute inset-0" onClick={end} aria-hidden="true" />
      {r ? (
        <motion.div aria-hidden="true" className="pointer-events-none absolute rounded-2xl ring-4 ring-lime-400" initial={false} animate={r} transition={{ type: "spring", stiffness: 300, damping: 32 }} style={{ boxShadow: "0 0 0 9999px rgba(22,10,34,0.62)" }} />
      ) : (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-plum-950/60" />
      )}
      <AnimatePresence mode="wait">
        <motion.div key={i} ref={card} tabIndex={-1} data-tour-card role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body"
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
          className="absolute rounded-3xl bg-white p-5 text-ink shadow-2xl outline-none" style={pos}>
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-plum-600"><Compass size={14} />Step {i + 1} of {list.length}</p>
            <button onClick={end} aria-label="Close the tour" className="grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-stone-100"><X size={18} /></button>
          </div>
          <h2 id="tour-title" className="display mt-1 text-xl font-semibold text-plum-800">{step.title}</h2>
          <p id="tour-body" className="mt-2 text-sm leading-relaxed text-ink/80">{step.body}</p>
          <div className="mt-4 h-1 overflow-hidden rounded-full bg-plum-50"><motion.div className="h-full bg-plum-600" initial={false} animate={{ width: `${((i + 1) / list.length) * 100}%` }} /></div>
          <div className="mt-4 flex items-center justify-between gap-2">
            <button disabled={i === 0} onClick={() => go(i - 1)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-plum-800 hover:bg-plum-50 disabled:opacity-30"><ArrowLeft size={16} />Back</button>
            {i < list.length - 1
              ? <button onClick={() => go(i + 1)} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-plum-800 px-5 text-sm font-bold text-white hover:bg-plum-700">Next<ArrowRight size={16} /></button>
              : <button onClick={end} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-lime-400 px-5 text-sm font-bold text-plum-950 hover:bg-lime-300">Finish</button>}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** A one-time invitation on the first visit, and a button to start again any time. */
export function TourInvite() {
  const params = useSearchParams();
  const router = useRouter();
  const [show, setShow] = useState(false);
  useEffect(() => { try { if (!localStorage.getItem("kora_toured") && params.get("tour") === null) setShow(true); } catch {} }, [params]);
  const close = () => { try { localStorage.setItem("kora_toured", "1"); } catch {} setShow(false); };
  return (
    <AnimatePresence>
      {show && (
        <motion.div role="region" aria-label="Welcome" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
          className="fixed inset-x-3 bottom-20 z-40 rounded-3xl bg-plum-900 p-5 text-white shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[360px] lg:bottom-6">
          <p className="display text-xl font-semibold">New here?</p>
          <p className="mt-1 text-sm text-plum-100">A 2-minute tour shows how an enquiry becomes a sale, step by step.</p>
          <div className="mt-4 flex gap-2">
            <button onClick={() => { close(); router.push("/console?tour=0"); }} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-lime-400 px-5 text-sm font-bold text-plum-950 hover:bg-lime-300"><Compass size={16} />Take the tour</button>
            <button onClick={close} className="min-h-11 rounded-full px-4 text-sm font-semibold text-plum-100 hover:bg-white/10">Not now</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
