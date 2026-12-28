import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="bg-plum-950 text-plum-200">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed">Plots and homes across the Lekki corridor. Kora Estates is a fictional developer built to demonstrate a lead-to-sale system.</p>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-lime-400">Estates</p>
          <ul className="mt-3 space-y-2 text-[15px]">
            {[["kora-gardens", "Kora Gardens, Ibeju-Lekki"], ["kora-bay", "Kora Bay, Epe"], ["kora-heights", "Kora Heights, Ajah"], ["kora-court", "Kora Court, Sangotedo"]].map(([s, l]) => (
              <li key={s}><Link href={`/estates/${s}`} className="hover:text-white">{l}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-lime-400">About this demo</p>
          <ul className="mt-3 space-y-2 text-[15px]">
            <li><Link href="/console" className="hover:text-white">Sales console</Link></li>
            <li><Link href="/case-study" className="hover:text-white">How it was built</Link></li>
            <li><Link href="/privacy" className="hover:text-white">Privacy note</Link></li>
            <li>Built by Aguedu Uchechukwu Gloria</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-5 text-sm text-plum-300 sm:px-6">Prices are illustrative. All names and data are fictional demo data.</p>
      </div>
    </footer>
  );
}
