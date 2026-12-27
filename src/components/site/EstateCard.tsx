"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { nairaShort } from "@/lib/money";
import { SitePlan } from "./SitePlan";

export function EstateCard({ e, i }: { e: { slug: string; name: string; area: string; tagline: string; fromPrice: number; status: string; kind: string }; i: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 36 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.6, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}>
      <Link href={`/estates/${e.slug}`} className="group flex h-full flex-col overflow-hidden rounded-[24px] border border-line bg-white transition duration-300 hover:-translate-y-1 hover:border-plum-300 hover:shadow-[0_24px_60px_-28px_rgba(43,22,64,0.45)]">
        <div className="relative aspect-[4/3] overflow-hidden">
          <SitePlan variant={e.slug as "kora-bay"} className="h-full w-full transition duration-700 group-hover:scale-105" animate={false} />
          <span className="absolute left-3 top-3 rounded-full bg-lime-400 px-3 py-1 text-xs font-bold text-plum-950">{e.status}</span>
        </div>
        <div className="flex flex-1 flex-col gap-2 p-5">
          <p className="flex items-center gap-1.5 text-sm text-muted"><MapPin size={14} />{e.area} · {e.kind === "plots" ? "Plots" : "Homes"}</p>
          <h3 className="display text-2xl font-semibold text-plum-800">{e.name}</h3>
          <p className="text-[15px] text-ink/75">{e.tagline}</p>
          <div className="mt-auto flex items-end justify-between pt-4">
            <p className="text-sm text-muted">From <span className="display block text-2xl font-semibold text-ink">{nairaShort(e.fromPrice)}</span></p>
            <span className="grid h-11 w-11 place-items-center rounded-full bg-plum-50 text-plum-800 transition group-hover:bg-lime-400 group-hover:text-plum-950"><ArrowUpRight size={20} /></span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
