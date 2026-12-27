import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, CircleDot, ExternalLink, Mail, MessageCircle, NotebookPen, Phone, Shuffle, Sparkles, Timer, UserPlus } from "lucide-react";
import { Avatar, Card, GradePill, StagePill } from "@/components/console/ui";
import { LeadActions } from "@/components/console/LeadActions";
import { MarkInspection, StageStepper } from "@/components/console/StageStepper";
import { ScoreRing } from "@/components/console/ScoreRing";
import { MessageList } from "@/components/console/MessageList";
import { TEMPLATE_LABEL } from "@/lib/email";
import { agentsList, getLeadDetail } from "@/lib/console-data";
import { ESTATES } from "@/lib/estates-data";
import { hasToken, portalId } from "@/lib/hubspot";
import { naira } from "@/lib/money";
import { BUDGETS, PAYMENTS, SOURCE_LABEL, STAGE_LABEL, TIMELINES, type Stage } from "@/lib/options";
import { prettyPhone } from "@/lib/phone";
import { getNow } from "@/lib/settings";
import { openSlots } from "@/lib/slots";
import { fmtDay, fmtTime, fmtWhen, workingHoursBetween } from "@/lib/time";
import { canAct, canSeeLead, getViewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";

const ACT_ICON: Record<string, typeof Phone> = { enquiry: Sparkles, call: Phone, whatsapp: MessageCircle, email: Mail, note: NotebookPen, stage: CircleDot, assign: UserPlus, reminder: Timer, inspection: CalendarDays, reassign: Shuffle };

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const d = await getLeadDetail(Number((await params).id));
  return { title: d?.lead.name ?? "Lead" };
}

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [v, now, data, agents, portal] = await Promise.all([getViewer(), getNow(), getLeadDetail(id), agentsList(), portalId()]);
  if (!data) notFound();
  const { lead, deals, activities, inspections, agent, sync, timer, messages } = data;
  if (!canSeeLead(v, lead.agentId)) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <h1 className="display text-3xl font-semibold text-plum-800">This lead belongs to another agent</h1>
        <p className="mt-3 text-muted">Agents only see their own buyers. Switch to Zainab in "Viewing as" to see every lead.</p>
        <Link href="/console" className="mt-6 inline-flex min-h-11 items-center rounded-full bg-lime-400 px-5 font-bold text-plum-950">Back to Today</Link>
      </div>
    );
  }
  const e = ESTATES.find((x) => x.slug === lead.estate)!;
  const unit = e.units.find((u) => u.id === lead.unit) ?? e.units[0];
  const slots = await openSlots(now);
  const parts = JSON.parse(lead.scoreParts) as [string, number][];
  const utm = JSON.parse(lead.utm) as Record<string, string>;
  const first = lead.name.split(" ")[0];
  const nextInsp = inspections.find((i) => i.status === "booked");
  const late = timer && timer.dueAt < now;
  const hsLink = portal && lead.hubspotContactId ? `https://app.hubspot.com/contacts/${portal}/record/0-1/${lead.hubspotContactId}` : null;
  const label = (arr: readonly { key: string; label: string }[], k: string) => arr.find((x) => x.key === k)?.label ?? k;

  return (
    <div className="flex flex-col gap-5">
      <Link href="/console/leads" className="inline-flex min-h-10 items-center gap-1.5 self-start text-sm font-semibold text-plum-700"><ArrowLeft size={16} />All leads</Link>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-5 bg-plum-800 p-5 text-white sm:flex-row sm:items-center sm:p-6">
          <Avatar name={lead.name} size={64} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><h1 className="display text-3xl font-semibold sm:text-4xl">{lead.name}</h1><GradePill grade={lead.grade} score={lead.score} />{lead.enquiries > 1 && <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold">Enquired {lead.enquiries} times</span>}</div>
            <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-plum-100">
              <a href={`tel:${lead.phone}`} className="inline-flex items-center gap-1.5 hover:text-white"><Phone size={15} />{prettyPhone(lead.phone)}</a>
              {lead.email && <a href={`mailto:${lead.email}`} className="inline-flex items-center gap-1.5 hover:text-white"><Mail size={15} />{lead.email}</a>}
            </p>
          </div>
          {timer && (
            <div className={`rounded-2xl px-4 py-3 text-sm ${late ? "bg-danger" : "bg-white/10"}`}>
              <p className="font-bold">{late ? "First call is late" : "First call due"}</p>
              <p className="opacity-90">{late ? `${Math.max(1, Math.round(workingHoursBetween(timer.dueAt, now) * 60))} working minutes over` : fmtWhen(timer.dueAt, now)}</p>
            </div>
          )}
        </div>
        <dl className="grid grid-cols-2 gap-px bg-line text-sm sm:grid-cols-3 lg:grid-cols-6">
          {[
            ["Estate", e.name], ["Interested in", `${unit.label}, ${unit.size}`], ["Budget", label(BUDGETS, lead.budget)],
            ["Buying", label(TIMELINES, lead.timeline)], ["Paying", label(PAYMENTS, lead.payment)], ["Came from", `${SOURCE_LABEL[lead.source]}${utm.utm_source ? ` (${utm.utm_source})` : ""}`],
          ].map(([k, val]) => <div key={k} className="bg-white p-4"><dt className="text-xs text-muted">{k}</dt><dd className="mt-0.5 font-semibold">{val}</dd></div>)}
        </dl>
      </Card>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_400px]">
        <div className="order-2 flex min-w-0 flex-col gap-5 lg:order-1">
          {deals.map((d) => (
            <Card key={d.id} className="p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="display text-xl font-semibold text-plum-800">{ESTATES.find((x) => x.slug === d.estate)?.name} deal</h2>
                <span className="flex items-center gap-2"><StagePill stage={d.stage} label={STAGE_LABEL[d.stage as Stage]} /><span className="tabular font-semibold">{naira(d.amount)}</span></span>
              </div>
              <StageStepper dealId={d.id} stage={d.stage as Stage} canAct={canAct(v)} lostReason={d.lostReason} />
            </Card>
          ))}

          {inspections.length > 0 && (
            <Card className="p-5">
              <h2 className="display text-xl font-semibold text-plum-800">Inspections</h2>
              <ul className="mt-3 divide-y divide-line">
                {inspections.map((i) => (
                  <li key={i.id} className="py-3">
                    <p className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold">{fmtDay(i.at)}, {fmtTime(i.at)} · {i.guests} {i.guests === 1 ? "person" : "people"}</span>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${i.status === "booked" ? "bg-lime-100 text-plum-900" : i.status === "attended" ? "bg-lime-400 text-plum-950" : i.status === "noshow" ? "bg-red-100 text-red-800" : "bg-stone-100 text-muted"}`}>{{ booked: "Booked", attended: "Came", noshow: "Didn't come", cancelled: "Cancelled" }[i.status]}</span></p>
                    {i.status === "booked" && i.at <= now && canAct(v) && <MarkInspection id={i.id} />}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {messages.length > 0 && (
            <section>
              <h2 className="display mb-3 text-xl font-semibold text-plum-800">Messages {lead.optedOut && <span className="ml-2 rounded-full bg-stone-100 px-2 py-0.5 align-middle text-xs font-bold text-muted">Unsubscribed</span>}</h2>
              <MessageList showLead={false} items={messages.map((m) => ({ id: m.id, leadId: m.leadId, leadName: lead.name, channel: m.channel, template: m.template, label: TEMPLATE_LABEL[m.template] ?? m.template, subject: m.subject, body: m.body, to: m.to, status: m.status, when: fmtWhen(m.at, now) }))} />
            </section>
          )}

          <Card className="p-5">
            <h2 className="display text-xl font-semibold text-plum-800">Timeline</h2>
            <ol className="relative mt-4 space-y-5 before:absolute before:bottom-2 before:left-[17px] before:top-2 before:w-px before:bg-line">
              {activities.map((a) => {
                const I = ACT_ICON[a.kind] ?? CircleDot;
                return (
                  <li key={a.id} className="relative flex gap-3">
                    <span className={`relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full ${a.kind === "whatsapp" ? "bg-lime-400 text-plum-950" : a.kind === "call" ? "bg-plum-800 text-white" : "bg-plum-50 text-plum-700"}`}><I size={16} /></span>
                    <div className="min-w-0 pt-1"><p className="text-sm"><b>{a.by}</b> <span className="text-ink/80">{a.note}</span></p><p className="text-xs text-muted">{fmtWhen(a.at, now)}</p></div>
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>

        <div className="order-1 flex min-w-0 flex-col gap-5 lg:order-2 lg:sticky lg:top-24">
          <LeadActions leadId={lead.id} phone={lead.phone} canAct={canAct(v)} isManager={v.role === "manager"} currentAgent={lead.agentId}
            ctx={{ first, agent: agent?.name ?? v.name, estate: e.name, area: e.area, price: unit.price, slot: slots[0] ? `${fmtDay(slots[0].at)} at ${fmtTime(slots[0].at)}` : undefined }}
            slots={slots} agents={agents.filter((a) => a.role === "agent").map((a) => ({ id: a.id, name: a.name }))} />

          <Card className="p-5">
            <div className="flex items-center gap-4">
              <ScoreRing score={lead.score} grade={lead.grade} />
              <div><p className="display text-xl font-semibold text-plum-800">Why {lead.score}?</p><p className="text-sm text-muted">Scored when they enquired. Hot is 70 or more.</p></div>
            </div>
            <ul className="mt-4 space-y-2 text-sm">
              {parts.map(([k, p]) => <li key={k} className="flex items-center justify-between gap-3"><span>{k}</span><span className="tabular rounded-full bg-lime-100 px-2 font-bold text-lime-700">+{p}</span></li>)}
              {!parts.length && <li className="text-muted">Nothing scored yet.</li>}
            </ul>
          </Card>

          <Card className="p-5 text-sm">
            <p className="flex items-center justify-between"><span className="font-semibold">Agent</span><span className="flex items-center gap-2">{agent && <Avatar name={agent.name} size={24} />}{agent?.name ?? "Nobody"}</span></p>
            {nextInsp && <p className="mt-3 flex items-center justify-between"><span className="font-semibold">Next inspection</span><span>{fmtDay(nextInsp.at)}, {fmtTime(nextInsp.at)}</span></p>}
            <p className="mt-3 flex items-center justify-between"><span className="font-semibold">HubSpot</span>
              {hsLink ? <a href={hsLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-plum-700 hover:underline">Contact {lead.hubspotContactId}<ExternalLink size={13} /></a>
                : <Link href="/console/hubspot" className="text-muted hover:underline">{!hasToken() ? "Not connected" : sync?.status === "failed" ? "Failed, see log" : sync ? "Queued" : "Not sent"}</Link>}
            </p>
            <p className="mt-3 flex items-center justify-between"><span className="font-semibold">Received</span><span>{fmtWhen(lead.createdAt, now)}</span></p>
          </Card>
        </div>
      </div>
    </div>
  );
}
