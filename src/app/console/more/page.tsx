import Link from "next/link";
import { ChevronRight, Plug, Settings } from "lucide-react";
import { PageHead } from "@/components/console/ui";

export const metadata = { title: "More" };

export default function More() {
  return (
    <div className="flex flex-col gap-5">
      <PageHead title="More" />
      <ul className="flex flex-col gap-2">
        {[{ href: "/console/settings", label: "Settings", sub: "Time limits, scoring, team, emails, audit log", icon: Settings }, { href: "/console/hubspot", label: "HubSpot", sub: "Sync log and connection", icon: Plug }].map((x) => (
          <li key={x.href}><Link href={x.href} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4"><x.icon className="text-plum-600" /><span className="flex-1"><b className="block">{x.label}</b><span className="text-sm text-muted">{x.sub}</span></span><ChevronRight size={18} className="text-muted" /></Link></li>
        ))}
        <li><Link href="/" className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4"><span className="flex-1 font-bold">Back to the website</span><ChevronRight size={18} className="text-muted" /></Link></li>
      </ul>
    </div>
  );
}
