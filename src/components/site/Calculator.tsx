"use client";
import clsx from "clsx";
import { motion } from "motion/react";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Rolling } from "@/components/ui/motion";
import { naira } from "@/lib/money";
import { PLANS, planFor, type PlanKey } from "@/lib/options";
import type { Unit } from "@/lib/estates-data";

type E = { slug: string; name: string; area: string; kind: string; units: Unit[] };

export function selectForEnquiry(estate: string, unit: string, plan: PlanKey) {
  window.dispatchEvent(new CustomEvent("kora:select", { detail: { estate, unit, plan } }));
  document.getElementById("enquire")?.scrollIntoView({ behavior: "smooth" });
}

export function Calculator({ estates, fixed }: { estates: E[]; fixed?: string }) {
  const [slug, setSlug] = useState(fixed ?? estates[0].slug);
  const e = estates.find((x) => x.slug === slug)!;
  const [unitId, setUnitId] = useState(e.units[0].id);
  const unit = e.units.find((u) => u.id === unitId) ?? e.units[0];
  const [plan, setPlan] = useState<PlanKey>("12m");
  const r = planFor(unit.price, plan);
  const chip = (on: boolean) => clsx("min-h-11 rounded-full border px-4 text-sm font-semibold transition", on ? "border-plum-800 bg-plum-800 text-white" : "border-line bg-white text-ink hover:border-plum-300");

  return (
    <div className="grid overflow-hidden rounded-[28px] border border-line bg-white lg:grid-cols-[1.1fr_1fr]">
      <div className="flex flex-col gap-6 p-6 sm:p-8">
        {!fixed && (
          <fieldset>
            <legend className="mb-2.5 text-sm font-semibold text-muted">Estate</legend>
            <div className="flex flex-wrap gap-2">
              {estates.map((x) => <button key={x.slug} type="button" onClick={() => { setSlug(x.slug); setUnitId(x.units[0].id); }} className={chip(x.slug === slug)} aria-pressed={x.slug === slug}>{x.name}</button>)}
            </div>
          </fieldset>
        )}
        <fieldset>
          <legend className="mb-2.5 text-sm font-semibold text-muted">{e.kind === "plots" ? "Plot size" : "Home type"}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {e.units.map((u) => (
              <button key={u.id} type="button" onClick={() => setUnitId(u.id)} aria-pressed={u.id === unit.id}
                className={clsx("flex min-h-14 items-center justify-between rounded-2xl border px-4 text-left transition", u.id === unit.id ? "border-plum-800 bg-plum-50 ring-1 ring-plum-800" : "border-line hover:border-plum-300")}>
                <span><span className="block font-semibold">{u.label}</span><span className="text-sm text-muted">{u.size}</span></span>
                <span className="tabular text-sm font-semibold">{naira(u.price)}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2.5 text-sm font-semibold text-muted">How you'll pay</legend>
          <div className="relative grid grid-cols-3 rounded-2xl bg-plum-50 p-1">
            {PLANS.map((p) => (
              <button key={p.key} type="button" onClick={() => setPlan(p.key)} aria-pressed={plan === p.key} className={clsx("relative z-10 min-h-11 rounded-xl text-sm font-semibold transition", plan === p.key ? "text-plum-950" : "text-plum-700")}>
                {plan === p.key && <motion.span layoutId={`plan-${fixed ?? "home"}`} className="absolute inset-0 -z-10 rounded-xl bg-lime-400 shadow-sm" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                {p.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm text-muted">{plan === "outright" ? "Best price. Allocation within 30 days of payment." : `30% deposit today, the rest over ${r.months} months. Plan price is ${Math.round(r.uplift * 1000) / 10}% above outright.`}</p>
        </fieldset>
      </div>
      <div className="relative flex flex-col justify-between gap-8 overflow-hidden bg-plum-800 p-6 text-white sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-lime-400/10 blur-2xl" />
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-lime-400">{e.name} · {unit.label}</p>
          <p className="mt-6 text-sm text-plum-200">{plan === "outright" ? "You pay" : "Deposit today"}</p>
          <p className="display mt-1 text-5xl font-semibold text-lime-400 sm:text-6xl"><Rolling value={plan === "outright" ? r.total : r.deposit} format={naira} /></p>
          {plan !== "outright" && (
            <>
              <p className="mt-6 text-sm text-plum-200">Then each month, for {r.months} months</p>
              <p className="display mt-1 text-3xl font-semibold"><Rolling value={r.monthly} format={naira} /></p>
              <div className="mt-5 flex gap-1" aria-hidden>
                {Array.from({ length: r.months }).map((_, i) => (
                  <motion.span key={`${plan}-${i}`} className="h-2 flex-1 rounded-full bg-lime-400/80" initial={{ scaleX: 0, originX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: i * 0.04 }} />
                ))}
              </div>
            </>
          )}
          <p className="mt-6 text-sm text-plum-200">Total <span className="tabular font-semibold text-white"><Rolling value={r.total} format={naira} /></span></p>
        </div>
        <button type="button" onClick={() => selectForEnquiry(slug, unit.id, plan)} className="inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-full bg-lime-400 px-6 font-semibold text-plum-950 transition hover:bg-lime-300">
          Ask about this <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}
