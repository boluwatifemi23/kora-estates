"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Check, Minus, Plus, RotateCcw } from "lucide-react";
import { resetTemplate, saveLimits, saveScoring, saveTemplate, setAvailable } from "@/lib/settings-actions";
import { scoreLead } from "@/lib/scoring";
import { BUDGETS } from "@/lib/options";
import type { DEFAULTS } from "@/lib/defaults";
import { Avatar, GradePill } from "./ui";

type R = { ok: boolean; message: string };
function useSave() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<R | null>(null);
  const run = (fn: () => Promise<R>) => start(async () => { const r = await fn(); setMsg(r); router.refresh(); setTimeout(() => setMsg(null), 5000); });
  const note = <AnimatePresence>{msg && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="status" className={clsx("rounded-xl px-3 py-2 text-sm font-medium", msg.ok ? "bg-lime-100 text-plum-900" : "bg-red-50 text-danger")}>{msg.message}</motion.p>}</AnimatePresence>;
  return { pending, run, note };
}
function Stepper({ value, set, min, max, step = 1, disabled, label }: { value: number; set: (n: number) => void; min: number; max: number; step?: number; disabled?: boolean; label: string }) {
  return (
    <span className="inline-flex items-center rounded-xl border border-line bg-white">
      <button type="button" disabled={disabled || value <= min} aria-label={`Less ${label}`} onClick={() => set(Math.max(min, +(value - step).toFixed(1)))} className="grid h-10 w-10 place-items-center disabled:opacity-30"><Minus size={14} /></button>
      <span className="tabular w-12 text-center font-bold" aria-label={label}>{value}</span>
      <button type="button" disabled={disabled || value >= max} aria-label={`More ${label}`} onClick={() => set(Math.min(max, +(value + step).toFixed(1)))} className="grid h-10 w-10 place-items-center disabled:opacity-30"><Plus size={14} /></button>
    </span>
  );
}
const saveBtn = "inline-flex min-h-11 items-center gap-2 rounded-full bg-lime-400 px-5 text-sm font-bold text-plum-950 transition hover:bg-lime-300 disabled:opacity-50";

export function LimitsForm({ limits, canEdit }: { limits: { hot: number; warm: number; cold: number }; canEdit: boolean }) {
  const [l, setL] = useState(limits);
  const { pending, run, note } = useSave();
  return (
    <div className="flex flex-col gap-3">
      {(["hot", "warm", "cold"] as const).map((g) => (
        <div key={g} className="flex items-center justify-between gap-3 rounded-2xl bg-plum-50/70 p-3">
          <span className="flex items-center gap-2"><GradePill grade={g} /><span className="text-sm">call within</span></span>
          <span className="flex items-center gap-2 text-sm"><Stepper label={`${g} hours`} value={l[g]} set={(n) => setL({ ...l, [g]: n })} min={0.5} max={30} step={g === "hot" ? 0.5 : 1} disabled={!canEdit} />working hours</span>
        </div>
      ))}
      <p className="text-sm text-muted">At the limit the agent is reminded. At twice the limit the lead moves to the next agent; after two moves it goes to you.</p>
      {canEdit && <button disabled={pending} onClick={() => run(() => saveLimits(l))} className={clsx(saveBtn, "self-start")}><Check size={16} />Save limits</button>}
      {note}
    </div>
  );
}

const W_LABEL: [keyof typeof DEFAULTS.weights, string][] = [
  ["budget", "Budget fits the estate"], ["timeline3m", "Buying within 3 months"], ["timeline6m", "Buying in 3 to 6 months"], ["timelineLater", "Buying later"],
  ["inspection", "Wants an inspection"], ["outright", "Paying outright"], ["plan", "On a payment plan"], ["referral", "Came by referral"], ["adsSocial", "Came from ads or social"], ["both", "Gave phone and email"],
];

export function ScoringForm({ weights, bands, canEdit }: { weights: typeof DEFAULTS.weights; bands: { hot: number; warm: number }; canEdit: boolean }) {
  const [w, setW] = useState(weights);
  const [b, setB] = useState(bands);
  const [rescore, setRescore] = useState(false);
  const [sample, setSample] = useState({ budget: "20-40", timeline: "3m", payment: "plan", wantsInspection: false, source: "ads", both: true });
  const { pending, run, note } = useSave();
  const s = useMemo(() => scoreLead({ ...sample, price: 18_500_000, email: sample.both ? "a@b.c" : null, phone: "x" }, w, b), [sample, w, b]);
  const max = w.budget + Math.max(w.timeline3m, w.timeline6m, w.timelineLater) + w.inspection + Math.max(w.outright, w.plan) + Math.max(w.referral, w.adsSocial) + w.both;
  const sel = "min-h-10 rounded-xl border border-line bg-white px-2 text-sm";
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="flex flex-col gap-2">
        {W_LABEL.map(([k, label]) => (
          <div key={k} className="flex items-center justify-between gap-3 border-b border-line py-1.5"><span className="text-sm">{label}</span><Stepper label={label} value={w[k]} set={(n) => setW({ ...w, [k]: n })} min={0} max={50} disabled={!canEdit} /></div>
        ))}
        <p className={clsx("text-sm", max === 100 ? "text-muted" : "text-danger")}>Highest possible score: {max}{max !== 100 && " (aim for 100 so the grades read as percentages)"}</p>
        <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
          <span className="flex items-center gap-2"><GradePill grade="hot" /> from <Stepper label="Hot from" value={b.hot} set={(n) => setB({ ...b, hot: n })} min={2} max={100} disabled={!canEdit} /></span>
          <span className="flex items-center gap-2"><GradePill grade="warm" /> from <Stepper label="Warm from" value={b.warm} set={(n) => setB({ ...b, warm: n })} min={1} max={99} disabled={!canEdit} /></span>
        </div>
        {canEdit && (<>
          <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={rescore} onChange={(e) => setRescore(e.target.checked)} className="h-5 w-5 accent-[#2b1640]" />Also rescore every open lead now</label>
          <button disabled={pending} onClick={() => run(() => saveScoring(w, b, rescore))} className={clsx(saveBtn, "self-start")}><Check size={16} />Save scoring</button>
        </>)}
        {note}
      </div>
      <div className="rounded-3xl bg-plum-800 p-5 text-white">
        <p className="text-sm font-bold text-lime-400">Try it on a buyer</p>
        <div className="mt-3 grid gap-2 text-sm text-ink">
          <select aria-label="Budget" className={sel} value={sample.budget} onChange={(e) => setSample({ ...sample, budget: e.target.value })}>{BUDGETS.map((x) => <option key={x.key} value={x.key}>Budget {x.label} (plot ₦18.5m)</option>)}</select>
          <select aria-label="Timeline" className={sel} value={sample.timeline} onChange={(e) => setSample({ ...sample, timeline: e.target.value })}><option value="3m">Within 3 months</option><option value="6m">3 to 6 months</option><option value="later">Later</option></select>
          <select aria-label="Payment" className={sel} value={sample.payment} onChange={(e) => setSample({ ...sample, payment: e.target.value })}><option value="outright">Outright</option><option value="plan">Payment plan</option><option value="unsure">Not sure</option></select>
          <select aria-label="Source" className={sel} value={sample.source} onChange={(e) => setSample({ ...sample, source: e.target.value })}><option value="ads">Ads</option><option value="social">Social</option><option value="referral">Referral</option><option value="direct">Direct</option></select>
          <label className="flex items-center gap-2 text-white"><input type="checkbox" checked={sample.wantsInspection} onChange={(e) => setSample({ ...sample, wantsInspection: e.target.checked })} className="h-4 w-4" />Wants an inspection</label>
          <label className="flex items-center gap-2 text-white"><input type="checkbox" checked={sample.both} onChange={(e) => setSample({ ...sample, both: e.target.checked })} className="h-4 w-4" />Gave phone and email</label>
        </div>
        <motion.p key={s.score} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="display mt-4 text-6xl font-semibold text-lime-400">{s.score}</motion.p>
        <p className="mt-1"><GradePill grade={s.grade} /></p>
      </div>
    </div>
  );
}

export function TeamForm({ agents, canEdit }: { agents: { id: string; name: string; available: boolean; open: number }[]; canEdit: boolean }) {
  const { pending, run, note } = useSave();
  return (
    <div className="flex flex-col gap-2">
      {agents.map((a) => (
        <div key={a.id} className="flex items-center gap-3 rounded-2xl border border-line p-3">
          <Avatar name={a.name} size={36} />
          <div className="min-w-0 flex-1"><p className="font-semibold">{a.name}</p><p className="text-xs text-muted">{a.open} open deals · {a.available ? "gets new leads in turn" : "away: skipped for new leads"}</p></div>
          <button role="switch" aria-checked={a.available} aria-label={`${a.name} available for new leads`} disabled={!canEdit || pending} onClick={() => run(() => setAvailable(a.id, !a.available))}
            className={clsx("flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors disabled:opacity-60", a.available ? "bg-plum-700" : "bg-stone-300")}>
            <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 32 }} className={clsx("h-6 w-6 rounded-full bg-white shadow", a.available && "ml-auto")} />
          </button>
        </div>
      ))}
      {note}
    </div>
  );
}

export function TemplateEditor({ items, canEdit }: { items: { key: string; label: string; subject: string; body: string; custom: boolean }[]; canEdit: boolean }) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [draft, setDraft] = useState({ subject: "", body: "" });
  const { pending, run, note } = useSave();
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted">Merge fields: <code className="rounded bg-plum-50 px-1">{"{first}"}</code> <code className="rounded bg-plum-50 px-1">{"{agent}"}</code> <code className="rounded bg-plum-50 px-1">{"{estate}"}</code> <code className="rounded bg-plum-50 px-1">{"{area}"}</code> <code className="rounded bg-plum-50 px-1">{"{price}"}</code> <code className="rounded bg-plum-50 px-1">{"{slot}"}</code>. Leave a blank line between paragraphs.</p>
      {items.map((t) => (
        <div key={t.key} className="rounded-2xl border border-line">
          <button onClick={() => { setOpenKey(openKey === t.key ? null : t.key); setDraft({ subject: t.subject, body: t.body }); }} aria-expanded={openKey === t.key} className="flex w-full items-center justify-between gap-3 p-3 text-left">
            <span className="min-w-0"><b className="block text-sm">{t.label}</b><span className="block truncate text-sm text-muted">{t.subject}</span></span>
            {t.custom && <span className="shrink-0 rounded-full bg-lime-100 px-2 py-0.5 text-xs font-bold text-lime-700">Edited</span>}
          </button>
          <AnimatePresence>
            {openKey === t.key && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="flex flex-col gap-2 border-t border-line p-3">
                  <label className="text-sm font-semibold">Subject<input disabled={!canEdit} value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} className="mt-1 min-h-11 w-full rounded-xl border border-line px-3 font-normal" /></label>
                  <label className="text-sm font-semibold">Text<textarea disabled={!canEdit} rows={7} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} className="mt-1 w-full rounded-xl border border-line p-3 font-normal" /></label>
                  {canEdit && <div className="flex flex-wrap gap-2">
                    <button disabled={pending} onClick={() => run(() => saveTemplate(t.key, draft.subject, draft.body))} className={saveBtn}><Check size={16} />Save email</button>
                    {t.custom && <button disabled={pending} onClick={() => run(() => resetTemplate(t.key))} className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-muted hover:bg-stone-100"><RotateCcw size={14} />Back to original</button>}
                  </div>}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
      {note}
    </div>
  );
}
