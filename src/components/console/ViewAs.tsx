"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, useTransition } from "react";
import { Check, ChevronDown } from "lucide-react";
import { setViewAs } from "@/lib/console-actions";
import { PERSONAS } from "@/lib/personas";
import { Avatar } from "./ui";

export function ViewAs({ current }: { current: string }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const f = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", f);
    document.addEventListener("keydown", k);
    return () => { document.removeEventListener("mousedown", f); document.removeEventListener("keydown", k); };
  }, []);
  const me = PERSONAS.find((p) => p.id === current) ?? PERSONAS[0];
  return (
    <div ref={ref} className="relative" data-tour="viewas">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" aria-label={`Viewing as ${me.label}. Change who you are viewing as`} className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3 text-sm transition hover:border-plum-300">
        <Avatar name={me.label} size={32} />
        <span className="hidden text-left leading-tight sm:block"><span className="block text-[11px] text-muted">Viewing as</span><b>{me.label.split(" ")[0]}</b></span>
        <ChevronDown size={15} className={`transition ${open ? "rotate-180" : ""} ${pending ? "animate-pulse" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} className="absolute right-0 z-50 mt-2 w-[min(88vw,320px)] rounded-2xl border border-line bg-white p-2 shadow-2xl">
            <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wider text-muted">See the console as</p>
            {PERSONAS.map((p) => (
              <button key={p.id} role="menuitem" onClick={() => { setOpen(false); start(() => setViewAs(p.id)); }} className="flex w-full items-start gap-3 rounded-xl p-3 text-left hover:bg-plum-50">
                <Avatar name={p.label} size={34} />
                <span className="min-w-0 flex-1"><b className="block text-sm">{p.label}</b><span className="text-xs text-muted">{p.blurb}</span></span>
                {p.id === current && <Check size={16} className="mt-1 text-plum-700" />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
