"use client";
import clsx from "clsx";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, BarChart3, Columns3, Compass, Gauge, Mail, Plug, Settings, Users } from "lucide-react";
import { Tour, TourInvite } from "./Tour";
import { DemoClock } from "./DemoClock";
import { Mark } from "@/components/site/Logo";
import { ViewAs } from "./ViewAs";
import type { Role } from "@/lib/personas";

const NAV = [
  { href: "/console", label: "Today", icon: Gauge, roles: ["manager", "agent", "marketing"] },
  { href: "/console/leads", label: "Leads", icon: Users, roles: ["manager", "agent", "marketing"] },
  { href: "/console/pipeline", label: "Pipeline", icon: Columns3, roles: ["manager", "agent", "marketing"] },
  { href: "/console/dashboard", label: "Dashboard", icon: BarChart3, roles: ["manager", "marketing"] },
  { href: "/console/messages", label: "Messages", icon: Mail, roles: ["manager", "agent", "marketing"] },
  { href: "/console/hubspot", label: "HubSpot", icon: Plug, roles: ["manager", "marketing"] },
  { href: "/console/settings", label: "Settings", icon: Settings, roles: ["manager", "marketing"] },
];

export function ConsoleShell({ viewer, role, clock, badges, tourLead, children }: { viewer: string; role: Role; clock: string; badges: Record<string, number>; tourLead: number; children: React.ReactNode }) {
  const path = usePathname();
  const nav = NAV.filter((n) => n.roles.includes(role));
  const isOn = (href: string) => (href === "/console" ? path === "/console" : path.startsWith(href));
  // phones get five tabs; Settings and HubSpot sit behind "More"
  const tabs = nav.length > 5 ? [...nav.filter((n) => !["/console/settings", "/console/hubspot"].includes(n.href)), { href: "/console/more", label: "More", icon: Settings, roles: [] }] : nav;

  return (
    <div className="min-h-dvh overflow-x-clip bg-mist lg:pl-64">
      <aside aria-label="Sidebar" className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-plum-900 p-4 text-plum-100 lg:flex">
        <Link href="/console" className="flex items-center gap-2.5 px-2 py-2"><Mark size={34} /><span className="display text-lg font-semibold text-white">Kora Sales</span></Link>
        <nav className="mt-8 flex flex-col gap-1" aria-label="Console">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={isOn(n.href) ? "page" : undefined} className={clsx("relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition", isOn(n.href) ? "text-plum-950" : "hover:bg-white/5 hover:text-white")}>
              {isOn(n.href) && <motion.span layoutId="side-on" className="absolute inset-0 rounded-xl bg-lime-400" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <n.icon size={18} className="relative" />
              <span className="relative flex-1">{n.label}</span>
              {!!badges[n.href] && <span className={clsx("relative rounded-full px-2 py-0.5 text-xs font-bold", isOn(n.href) ? "bg-plum-900 text-lime-400" : "bg-lime-400 text-plum-950")}>{badges[n.href]}</span>}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-3">
          <DemoClock clock={clock} />
          <Link href="/" className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold hover:bg-white/5"><ArrowLeft size={16} />Back to the website</Link>
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-line bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/console" aria-label="Kora Sales, Today" className="flex items-center gap-2 lg:hidden"><Mark size={32} /><span className="display hidden whitespace-nowrap font-semibold text-plum-800 min-[440px]:inline">Kora Sales</span></Link>
          <p className="hidden text-sm text-muted lg:block"><span className="rounded-full bg-lime-400 px-2 py-0.5 text-xs font-bold text-plum-950">Demo</span> Kora Estates is fictional. Changes sync to HubSpot when connected.</p>
          <div className="flex items-center gap-2">
            <Link href={`${path}?tour=0`} scroll={false} aria-label="Take the tour" className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold text-plum-700 hover:bg-plum-50 sm:px-3"><Compass size={18} /><span className="hidden sm:inline">Tour</span></Link>
            <span className="lg:hidden"><DemoClock clock={clock} compact /></span>
            <ViewAs current={viewer} />
          </div>
        </div>
      </header>

      <Suspense><Tour role={role} leadId={tourLead} /><TourInvite /></Suspense>
      <main id="main" className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur-md lg:hidden" aria-label="Console tabs">
        <div className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
          {tabs.map((n) => (
            <Link key={n.href} href={n.href} aria-current={isOn(n.href) ? "page" : undefined} className={clsx("relative flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold", isOn(n.href) ? "text-plum-800" : "text-muted")}>
              {isOn(n.href) && <motion.span layoutId="tab-on" className="absolute top-0 h-1 w-10 rounded-full bg-lime-500" />}
              <span className="relative"><n.icon size={21} />{!!badges[n.href] && <span className="absolute -right-3 -top-1.5 rounded-full bg-danger px-1.5 text-[10px] font-bold text-white">{badges[n.href]}</span>}</span>
              {n.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
