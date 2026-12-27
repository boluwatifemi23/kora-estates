"use client";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import Link from "next/link";
import { CalendarCheck2, CalendarClock, ChevronRight, FileText, MessageCircle, Phone, PhoneMissed, Timer } from "lucide-react";
import { GradePill } from "./ui";
import { Avatar } from "./ui";
import type { QueueItem } from "@/lib/console-data";

const ICON = { late: Timer, call: Phone, "inspection-today": CalendarCheck2, "inspection-mark": CalendarClock, "inspection-soon": CalendarClock, offer: FileText, chase: MessageCircle, follow: PhoneMissed };

export function QueueList({ items: all, estateName, agentName, whenLabel, showAgent, limit = 999, empty = "Nothing waiting. Every lead has been called and followed up." }: { items: QueueItem[]; estateName: Record<string, string>; agentName: Record<string, string>; whenLabel: Record<string, string>; showAgent: boolean; limit?: number; empty?: string }) {
  const [more, setMore] = useState(false);
  const items = more ? all : all.slice(0, limit);
  if (!all.length) return <p className="rounded-3xl border border-dashed border-line bg-white p-8 text-center text-muted">{empty}</p>;
  return (
    <>
    <ul className="flex flex-col gap-2.5">
      <AnimatePresence initial={false}>
        {items.map((it, i) => {
          const I = ICON[it.kind];
          return (
            <motion.li key={it.key} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ delay: Math.min(i, 12) * 0.03 }}>
              <Link href={`/console/leads/${it.leadId}`} className={clsx("group flex items-center gap-3 rounded-2xl border bg-white p-3 pr-4 transition hover:border-plum-300 hover:shadow-md sm:gap-4", it.urgent ? "border-red-200" : "border-line")}>
                <span className={clsx("relative grid h-11 w-11 shrink-0 place-items-center rounded-xl", it.kind === "late" ? "bg-danger text-white" : it.urgent ? "bg-red-50 text-danger" : "bg-plum-50 text-plum-700")}>
                  <I size={20} />
                  {it.kind === "late" && <span className="absolute -right-1 -top-1 h-3 w-3 animate-ping rounded-full bg-danger" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1"><b className="truncate">{it.name}</b><GradePill grade={it.grade} score={it.score} /></span>
                  <span className="mt-0.5 block truncate text-sm text-muted"><span className={clsx("font-semibold", it.urgent ? "text-danger" : "text-plum-700")}>{it.title}</span> · {whenLabel[it.key]} · {estateName[it.estate]}</span>
                </span>
                {showAgent && it.agentId && <span className="hidden items-center gap-2 text-sm text-muted md:flex"><Avatar name={agentName[it.agentId]} size={26} />{agentName[it.agentId].split(" ")[0]}</span>}
                <ChevronRight size={18} className="shrink-0 text-muted transition group-hover:translate-x-0.5" />
              </Link>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
    {all.length > limit && <button onClick={() => setMore(!more)} className="mt-3 min-h-11 w-full rounded-2xl border border-line bg-white text-sm font-semibold text-plum-700 hover:border-plum-300">{more ? "Show fewer" : `Show all ${all.length}`}</button>}
    </>
  );
}
