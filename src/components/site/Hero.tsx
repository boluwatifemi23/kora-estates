"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { SitePlan } from "./SitePlan";

const words = ["Land", "and", "homes", "in", "Lagos,", "without", "the", "runaround."];

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-plum-800 text-white">
      <div aria-hidden className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-plum-600/40 blur-3xl" />
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pb-24 lg:pt-16">
        <div className="relative">
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1.5 text-sm text-plum-100">
            <span className="h-2 w-2 rounded-full bg-lime-400" /> Ibeju-Lekki · Epe · Ajah · Sangotedo
          </motion.p>
          <h1 className="display mt-6 text-[44px] font-semibold leading-[1.02] sm:text-6xl lg:text-7xl">
            {words.map((w, i) => (
              <motion.span key={i} className={`inline-block ${w === "runaround." ? "text-lime-400" : ""}`} initial={{ opacity: 0, y: 28, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: 0.1 + i * 0.06, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
                {w}&nbsp;
              </motion.span>
            ))}
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="mt-6 max-w-xl text-lg leading-relaxed text-plum-100">
            Serviced plots from ₦9.5m and finished homes along the Lekki corridor. Tell us what you want, and your own agent calls you, books you on a Saturday inspection and stays with you to allocation.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.85 }} className="mt-8 flex flex-wrap gap-3">
            <Link href="#estates" className="inline-flex min-h-13 items-center gap-2 rounded-full bg-lime-400 px-6 py-3.5 font-bold text-plum-950 transition hover:bg-lime-300">Find your estate <ArrowRight size={18} /></Link>
            <Link href="#enquire" className="inline-flex min-h-13 items-center gap-2 rounded-full border border-white/25 px-6 py-3.5 font-semibold transition hover:bg-white/10"><CalendarDays size={18} />Book a Saturday inspection</Link>
          </motion.div>
          <motion.dl initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/15 pt-6">
            {[["4", "estates"], ["₦9.5m", "plots from"], ["Sat", "inspections weekly"]].map(([a, b]) => (
              <div key={b}><dt className="sr-only">{b}</dt><dd className="display text-3xl font-semibold text-lime-400">{a}</dd><dd className="text-sm text-plum-200">{b}</dd></div>
            ))}
          </motion.dl>
        </div>
        <motion.div initial={{ opacity: 0, scale: 0.94, rotate: -1.5 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ delay: 0.25, duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className="relative">
          <div className="overflow-hidden rounded-[32px] border border-white/10 shadow-[0_40px_120px_-40px_rgba(0,0,0,0.6)]">
            <SitePlan variant="hero" className="aspect-[4/3] w-full" />
          </div>
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.3 }} className="absolute -bottom-5 left-4 flex animate-float items-center gap-3 rounded-2xl bg-white p-3 pr-5 text-ink shadow-xl sm:-left-6">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-lime-400 font-bold text-plum-950">12</span>
            <span className="text-sm leading-tight"><b className="block">plots available</b><span className="text-muted">Kora Gardens, phase 2</span></span>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5 }} className="absolute -top-4 right-4 rounded-2xl bg-plum-950/90 px-4 py-3 text-sm text-white shadow-xl backdrop-blur sm:-right-4">
            <span className="flex items-center gap-2"><span className="h-2 w-2 animate-pulse rounded-full bg-lime-400" />Next inspection: Saturday, 10am</span>
          </motion.div>
        </motion.div>
      </div>
      <div className="relative overflow-hidden border-t border-white/10 bg-plum-900 py-4" aria-hidden>
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap text-lg text-plum-200">
          {Array.from({ length: 2 }).flatMap((_, k) => ["Kora Gardens · Ibeju-Lekki", "Kora Bay · Epe", "Kora Heights · Ajah", "Kora Court · Sangotedo", "Inspections every Saturday", "Payment plans up to 12 months"].map((t) => (
            <span key={`${k}-${t}`} className="flex items-center gap-10"><span className="display">{t}</span><span className="h-1.5 w-1.5 rounded-full bg-lime-400" /></span>
          )))}
        </div>
      </div>
    </section>
  );
}
