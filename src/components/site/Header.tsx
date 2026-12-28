"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Logo } from "./Logo";

const NAV = [
  { href: "/#estates", label: "Estates" },
  { href: "/#calculator", label: "Payment plans" },
  { href: "/#how", label: "How buying works" },
];

export function DemoBar() {
  return (
    <div role="region" aria-label="Demo notice" className="bg-lime-400 text-plum-950">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 text-[13px] sm:px-6">
        <p><b>Demo site.</b> <span className="hidden sm:inline">Kora Estates is a fictional developer; enquiries go into a real HubSpot CRM.</span><span className="sm:hidden">Kora Estates is fictional.</span></p>
        <span className="flex shrink-0 items-center gap-4">
          <Link href="/case-study" className="hidden font-semibold underline underline-offset-4 md:inline">How it was built</Link>
          <Link href="/console?tour=0" className="hidden font-semibold underline underline-offset-4 sm:inline">Take the 2-minute tour</Link>
          <Link href="/console" className="inline-flex items-center gap-1 font-semibold underline-offset-4 hover:underline">Sales console <ArrowUpRight size={14} /></Link>
        </span>
      </div>
    </div>
  );
}

export function Header({ dark = false }: { dark?: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 24);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);
  const light = dark && !scrolled;

  return (
    <header className={`sticky top-0 z-40 transition-colors duration-300 ${scrolled ? "border-b border-line bg-white/90 backdrop-blur-md" : dark ? "bg-plum-800" : "bg-mist"}`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-[72px] sm:px-6">
        <Logo light={light} />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={`rounded-full px-4 py-2 text-[15px] font-medium transition ${light ? "text-plum-100 hover:bg-white/10 hover:text-white" : "text-ink/80 hover:bg-plum-50 hover:text-plum-800"}`}>{n.label}</Link>
          ))}
          <Link href="/#enquire" className="ml-2 inline-flex min-h-11 items-center rounded-full bg-lime-400 px-5 font-semibold text-plum-950 transition hover:bg-lime-300">Book an inspection</Link>
        </nav>
        <button onClick={() => setOpen(true)} aria-label="Open menu" className={`grid h-11 w-11 place-items-center rounded-xl md:hidden ${light ? "text-white" : "text-plum-800"}`}><Menu /></button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 bg-plum-900 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Menu">
            <div className="flex h-16 items-center justify-between px-4"><Logo light /><button onClick={() => setOpen(false)} aria-label="Close menu" className="grid h-11 w-11 place-items-center rounded-xl text-white"><X /></button></div>
            <nav className="flex flex-col gap-2 px-4 pt-6">
              {[...NAV, { href: "/#enquire", label: "Book an inspection" }].map((n, i) => (
                <motion.div key={n.href} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.06 }}>
                  <Link href={n.href} onClick={() => setOpen(false)} className="display block rounded-2xl px-3 py-4 text-3xl text-white hover:bg-white/5">{n.label}</Link>
                </motion.div>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
