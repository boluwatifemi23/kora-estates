"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";

type Opt = { value: string; label: string };
export function LeadFilters({ agents, estates, showAgent }: { agents: Opt[]; estates: Opt[]; showAgent: boolean }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp.toString());
    if (v) n.set(k, v); else n.delete(k);
    router.replace(`/console/leads${n.toString() ? `?${n}` : ""}`, { scroll: false });
  };
  useEffect(() => {
    const t = setTimeout(() => { if ((sp.get("q") ?? "") !== q) set("q", q); }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const sel = "min-h-11 rounded-xl border border-line bg-white px-3 text-sm";
  const any = ["q", "grade", "stage", "agent", "source", "estate"].some((k) => sp.get(k));
  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
      <label className="flex min-h-11 flex-1 items-center gap-2 rounded-xl border border-line bg-white px-3 focus-within:border-plum-400">
        <Search size={16} className="text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or email" aria-label="Search leads" className="w-full bg-transparent text-sm outline-none" />
      </label>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <select aria-label="Grade" className={sel} value={sp.get("grade") ?? ""} onChange={(e) => set("grade", e.target.value)}><option value="">All grades</option><option value="hot">Hot</option><option value="warm">Warm</option><option value="cold">Cold</option></select>
        <select aria-label="Stage" className={sel} value={sp.get("stage") ?? ""} onChange={(e) => set("stage", e.target.value)}>
          <option value="">All stages</option>{[["new", "New enquiry"], ["contacted", "Contacted"], ["booked", "Inspection booked"], ["inspected", "Inspected"], ["offer", "Offer sent"], ["won", "Deposit paid"], ["lost", "Lost"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select aria-label="Estate" className={sel} value={sp.get("estate") ?? ""} onChange={(e) => set("estate", e.target.value)}><option value="">All estates</option>{estates.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
        <select aria-label="Source" className={sel} value={sp.get("source") ?? ""} onChange={(e) => set("source", e.target.value)}><option value="">All sources</option><option value="ads">Ads</option><option value="social">Social media</option><option value="referral">Referral</option><option value="direct">Direct</option></select>
        {showAgent && <select aria-label="Agent" className={sel} value={sp.get("agent") ?? ""} onChange={(e) => set("agent", e.target.value)}><option value="">All agents</option>{agents.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>}
        {any && <button onClick={() => { setQ(""); router.replace("/console/leads"); }} className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl px-3 text-sm font-semibold text-plum-700 hover:bg-plum-50"><X size={14} />Clear</button>}
      </div>
    </div>
  );
}
