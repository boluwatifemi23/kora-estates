"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { CalendarDays, Check, Loader2, Minus, Plus } from "lucide-react";
import { submitEnquiry } from "@/lib/actions";
import { naira } from "@/lib/money";
import { BUDGETS, PAYMENTS, TIMELINES } from "@/lib/options";
import { fmtDay, fmtTime } from "@/lib/time";
import type { Unit } from "@/lib/estates-data";

type E = { slug: string; name: string; units: Unit[] };

const field = "mt-1.5 min-h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] text-ink placeholder:text-muted outline-none transition focus:border-plum-500 focus:ring-2 focus:ring-plum-200";

function Choice({ name, options, value, onChange, error }: { name: string; options: readonly { key: string; label: string }[]; value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <div className="mt-1.5 flex flex-wrap gap-2" role="radiogroup" aria-invalid={!!error}>
      {options.map((o) => (
        <label key={o.key} className={clsx("inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-lime-400", value === o.key ? "border-lime-400 bg-lime-400 text-plum-950" : "border-line bg-white text-ink hover:border-plum-300")}>
          <input type="radio" name={name} value={o.key} checked={value === o.key} onChange={() => onChange(o.key)} className="sr-only" />
          {o.label}
        </label>
      ))}
    </div>
  );
}

export function EnquiryForm({ estates, slots, defaultEstate, dark = false }: { estates: E[]; slots: { at: string; left: number }[]; defaultEstate?: string; dark?: boolean }) {
  const router = useRouter();
  const [estate, setEstate] = useState(defaultEstate ?? estates[0].slug);
  const e = estates.find((x) => x.slug === estate)!;
  const [unit, setUnit] = useState(e.units[0].id);
  const [budget, setBudget] = useState("");
  const [timeline, setTimeline] = useState("");
  const [payment, setPayment] = useState("");
  const [inspect, setInspect] = useState(false);
  const [slot, setSlot] = useState("");
  const [guests, setGuests] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const [track, setTrack] = useState<Record<string, string>>({});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const t: Record<string, string> = { referrer: document.referrer };
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "ref"]) { const v = q.get(k); if (v) t[k] = v; }
    const u = q.get("unit");
    if (u && e.units.some((x) => x.id === u)) setUnit(u);
    setTrack(t);
    const sel = (ev: Event) => {
      const d = (ev as CustomEvent).detail as { estate: string; unit: string; plan: string };
      setEstate(d.estate); setUnit(d.unit); setPayment(d.plan === "outright" ? "outright" : "plan");
    };
    window.addEventListener("kora:select", sel);
    return () => window.removeEventListener("kora:select", sel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = (fd: FormData) => start(async () => {
    const r = await submitEnquiry(fd);
    if (!r.ok) {
      setErrors(r.errors);
      const first = Object.keys(r.errors)[0];
      formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    router.push(`/thank-you?l=${r.leadId}`);
  });

  const label = clsx("block text-sm font-semibold", dark ? "text-plum-100" : "text-ink");
  const err = (k: string) => (errors[k] ? <p className="mt-1.5 text-sm font-medium text-danger" role="alert">{errors[k]}</p> : null);

  return (
    <form ref={formRef} action={submit} className="grid gap-5 sm:grid-cols-2" noValidate>
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {Object.entries(track).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <div data-field="name"><label className={label} htmlFor="f-name">Full name</label><input id="f-name" name="name" autoComplete="name" className={field} aria-invalid={!!errors.name} placeholder="Adaeze Okafor" />{err("name")}</div>
      <div data-field="phone"><label className={label} htmlFor="f-phone">Phone (WhatsApp)</label><input id="f-phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" className={field} aria-invalid={!!errors.phone} placeholder="0803 123 4567" />{err("phone")}</div>
      <div data-field="email" className="sm:col-span-2"><label className={label} htmlFor="f-email">Email <span className="font-normal opacity-70">(for your brochure and reminders)</span></label><input id="f-email" name="email" type="email" autoComplete="email" className={field} aria-invalid={!!errors.email} placeholder="you@example.com" />{err("email")}</div>

      <div data-field="estate">
        <label className={label} htmlFor="f-estate">Estate</label>
        <select id="f-estate" name="estate" value={estate} onChange={(ev) => { setEstate(ev.target.value); setUnit(estates.find((x) => x.slug === ev.target.value)!.units[0].id); }} className={field}>
          {estates.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}
        </select>
      </div>
      <div data-field="unit">
        <label className={label} htmlFor="f-unit">Plot or home</label>
        <select id="f-unit" name="unit" value={unit} onChange={(ev) => setUnit(ev.target.value)} className={field}>
          {e.units.map((u) => <option key={u.id} value={u.id}>{u.label} · {u.size} · {naira(u.price)}</option>)}
        </select>
      </div>

      <div data-field="budget" className="sm:col-span-2"><span className={label}>Budget</span><Choice name="budget" options={BUDGETS} value={budget} onChange={setBudget} error={errors.budget} />{err("budget")}</div>
      <div data-field="timeline" className="sm:col-span-2"><span className={label}>When do you plan to buy?</span><Choice name="timeline" options={TIMELINES} value={timeline} onChange={setTimeline} error={errors.timeline} />{err("timeline")}</div>
      <div data-field="payment" className="sm:col-span-2"><span className={label}>How would you like to pay?</span><Choice name="payment" options={PAYMENTS} value={payment} onChange={setPayment} error={errors.payment} />{err("payment")}</div>

      <div data-field="slot" className={clsx("rounded-2xl border p-4 sm:col-span-2", dark ? "border-white/15 bg-white/5" : "border-line bg-plum-50/60")}>
        <label className="flex cursor-pointer items-center gap-3">
          <input type="checkbox" checked={inspect} onChange={(ev) => { setInspect(ev.target.checked); if (!ev.target.checked) setSlot(""); }} className="h-5 w-5 accent-[#2b1640]" />
          <span className={clsx("flex items-center gap-2 font-semibold", dark ? "text-white" : "text-plum-800")}><CalendarDays size={18} />Book a site inspection too</span>
        </label>
        <AnimatePresence initial={false}>
          {inspect && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <p className={clsx("mt-3 text-sm", dark ? "text-plum-200" : "text-muted")}>We drive you round the estate. Pick a time:</p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {slots.map((s) => (
                  <label key={s.at} className={clsx("flex min-h-14 cursor-pointer flex-col justify-center rounded-xl border px-3 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-lime-400", slot === s.at ? "border-lime-400 bg-lime-400 text-plum-950" : dark ? "border-white/15 text-white hover:border-white/40" : "border-line bg-white text-ink hover:border-plum-300")}>
                    <input type="radio" name="slot" value={s.at} checked={slot === s.at} onChange={() => setSlot(s.at)} className="sr-only" />
                    <span className="font-semibold">{fmtDay(s.at)}, {fmtTime(s.at)}</span>
                    <span className="text-xs opacity-75">{s.left} {s.left === 1 ? "place" : "places"} left</span>
                  </label>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-3 text-sm">
                <span className={dark ? "text-plum-100" : ""}>People coming</span>
                <span className={clsx("inline-flex items-center rounded-xl border", dark ? "border-white/20 text-white" : "border-line bg-white")}>
                  <button type="button" aria-label="Fewer people" onClick={() => setGuests(Math.max(1, guests - 1))} className="grid h-10 w-10 place-items-center"><Minus size={14} /></button>
                  <span className="w-6 text-center font-semibold tabular">{guests}</span>
                  <button type="button" aria-label="More people" onClick={() => setGuests(Math.min(3, guests + 1))} className="grid h-10 w-10 place-items-center"><Plus size={14} /></button>
                </span>
                <input type="hidden" name="guests" value={guests} />
              </div>
              {err("slot")}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="sm:col-span-2"><label className={label} htmlFor="f-msg">Anything else? <span className="font-normal opacity-70">(optional)</span></label><textarea id="f-msg" name="message" rows={3} className={clsx(field, "py-3")} placeholder="e.g. I live in London and want a video call first" /></div>

      <div data-field="consent" className="sm:col-span-2">
        <label className={clsx("flex cursor-pointer items-start gap-3 text-sm", dark ? "text-plum-100" : "text-ink/80")}>
          <input type="checkbox" name="consent" className="mt-0.5 h-5 w-5 shrink-0 accent-[#2b1640]" />
          <span>I agree that Kora Estates can contact me by phone, WhatsApp and email about this enquiry, as described in the <a href="/privacy" className="font-semibold underline underline-offset-2">privacy note</a>.</span>
        </label>
        {err("consent")}
      </div>

      <div className="sm:col-span-2">
        <button disabled={pending} className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-lime-400 px-8 text-[17px] font-bold text-plum-950 transition hover:bg-lime-300 disabled:opacity-70 sm:w-auto">
          {pending ? <><Loader2 size={18} className="animate-spin" />Sending…</> : <><Check size={18} />{inspect && slot ? "Book my inspection" : "Send my enquiry"}</>}
        </button>
        <p className={clsx("mt-3 text-sm", dark ? "text-plum-200" : "text-muted")}>An agent will call you during working hours, Monday to Saturday, 8am to 6pm.</p>
      </div>
    </form>
  );
}
