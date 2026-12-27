import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { fmtDay, fmtTime } from "@/lib/time";

const NAV = [
  { href: "/console", label: "Leads" },
  { href: "/console/hubspot", label: "HubSpot" },
];

export function ConsoleHeader({ now, active }: { now: string; active: string }) {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-6">
          <Logo />
          <nav className="flex gap-1" aria-label="Console">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} aria-current={active === n.href ? "page" : undefined}
                className={`min-h-10 rounded-full px-3 py-2 text-sm font-semibold sm:px-4 ${active === n.href ? "bg-plum-800 text-white" : "text-ink/70 hover:bg-plum-50"}`}>{n.label}</Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="hidden rounded-full bg-plum-50 px-3 py-1.5 font-semibold text-plum-800 md:inline">Demo clock: {fmtDay(now)}, {fmtTime(now)}</span>
          <Link href="/" className="hidden min-h-11 items-center gap-1.5 font-semibold text-plum-700 sm:inline-flex"><ArrowLeft size={16} />Website</Link>
        </div>
      </div>
    </header>
  );
}
