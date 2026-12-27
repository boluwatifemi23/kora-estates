import Link from "next/link";
import { and, desc, eq, inArray, like } from "drizzle-orm";
import { Bot, CircleDot, Mail, Shuffle, Timer } from "lucide-react";
import { db, schema } from "@/db";
import { MessageList, type Msg } from "@/components/console/MessageList";
import { Card, PageHead } from "@/components/console/ui";
import { emailMode, ownerEmail, TEMPLATE_LABEL } from "@/lib/email";
import { getNow, getSetting } from "@/lib/settings";
import { fmtWhen } from "@/lib/time";
import { getViewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Messages" };

export default async function Messages({ searchParams }: { searchParams: Promise<{ tab?: string; ch?: string }> }) {
  const { tab = "messages", ch = "" } = await searchParams;
  const [v, now, last] = await Promise.all([getViewer(), getNow(), getSetting("last_run")]);
  const mine = v.role === "agent" ? [eq(schema.leads.agentId, v.id)] : [];
  const live = emailMode() === "live";
  const tabs = [["messages", "Emails and WhatsApp"], ["log", "Automation log"]];

  let body: React.ReactNode;
  if (tab === "log") {
    const rows = await db.select({ a: schema.activities, name: schema.leads.name }).from(schema.activities).innerJoin(schema.leads, eq(schema.leads.id, schema.activities.leadId))
      .where(and(eq(schema.activities.by, "System"), inArray(schema.activities.kind, ["reminder", "assign", "email"]), ...mine)).orderBy(desc(schema.activities.at), desc(schema.activities.id)).limit(120).all();
    const icon = (kind: string, note: string) => (kind === "reminder" ? Timer : kind === "email" ? Mail : note.startsWith("Assigned") || note.startsWith("Scored") ? Bot : Shuffle);
    body = (
      <Card className="p-5">
        <ul className="divide-y divide-line">
          {rows.map(({ a, name }) => { const I = icon(a.kind, a.note); return (
            <li key={a.id} className="flex items-start gap-3 py-3">
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${a.kind === "assign" && !a.note.startsWith("Assigned") && !a.note.startsWith("Scored") ? "bg-red-50 text-danger" : a.kind === "reminder" ? "bg-lime-100 text-lime-700" : "bg-plum-50 text-plum-700"}`}><I size={16} /></span>
              <div className="min-w-0 flex-1"><p className="text-sm"><Link href={`/console/leads/${a.leadId}`} className="font-semibold hover:underline">{name}</Link> <span className="text-ink/80">{a.note}</span></p><p className="text-xs text-muted">{fmtWhen(a.at, now)}</p></div>
            </li>); })}
          {!rows.length && <li className="py-8 text-center text-muted"><CircleDot className="mx-auto mb-2" />Nothing yet. Move the demo clock forward to see the rules run.</li>}
        </ul>
      </Card>
    );
  } else {
    const rows = await db.select({ m: schema.messages, name: schema.leads.name }).from(schema.messages).innerJoin(schema.leads, eq(schema.leads.id, schema.messages.leadId))
      .where(and(...mine, ...(ch === "email" || ch === "whatsapp" ? [eq(schema.messages.channel, ch)] : ch === "staff" ? [like(schema.messages.template, "agent-%")] : []))).orderBy(desc(schema.messages.at), desc(schema.messages.id)).limit(150).all();
    const items: Msg[] = rows.map(({ m, name }) => ({ id: m.id, leadId: m.leadId, leadName: name, channel: m.channel, template: m.template, label: TEMPLATE_LABEL[m.template] ?? m.template, subject: m.subject, body: m.body, to: m.to, status: m.status, when: fmtWhen(m.at, now) }));
    body = (
      <>
        <nav className="flex gap-2 overflow-x-auto" aria-label="Filter messages" data-tour="messages">
          {[["", "All"], ["email", "Emails to buyers"], ["whatsapp", "WhatsApp"], ["staff", "Alerts to staff"]].map(([k, l]) => (
            <Link key={k} href={`/console/messages${k ? `?ch=${k}` : ""}`} className={`min-h-10 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold ${ch === k ? "border-plum-800 bg-plum-800 text-white" : "border-line bg-white hover:border-plum-300"}`}>{l}</Link>
          ))}
        </nav>
        <MessageList items={items} />
      </>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHead eyebrow="Automation" title="Messages" sub="Every email and WhatsApp message the system wrote, and every rule it ran. Click a message to see it as the buyer would." />
      <div className={`flex flex-col gap-1 rounded-3xl p-5 sm:flex-row sm:items-center sm:justify-between ${live ? "bg-plum-800 text-white" : "border border-line bg-white"}`}>
        <div>
          <p className="font-bold">{live ? "Real email is on" : "Emails are shown here, not sent"}</p>
          <p className={`text-sm ${live ? "text-plum-100" : "text-muted"}`}>{live ? `Through Resend, only to ${ownerEmail()}. Enquire on the website with that address to get the real emails. Up to 90 a day.` : "Add RESEND_API_KEY and OWNER_EMAIL to .env.local to get real emails at your own address."}</p>
        </div>
        {last.at && <p className={`text-sm ${live ? "text-plum-200" : "text-muted"}`}>Last run {fmtWhen(last.at, now)}</p>}
      </div>
      <nav className="flex gap-1 self-start rounded-2xl border border-line bg-white p-1">
        {tabs.map(([k, l]) => <Link key={k} href={`/console/messages${k === "log" ? "?tab=log" : ""}`} className={`min-h-10 rounded-xl px-4 py-2 text-sm font-semibold ${tab === k ? "bg-lime-400 text-plum-950" : "text-muted hover:text-ink"}`}>{l}</Link>)}
      </nav>
      {body}
    </div>
  );
}
