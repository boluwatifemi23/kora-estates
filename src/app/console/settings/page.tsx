import { desc, eq, notInArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { Card, PageHead } from "@/components/console/ui";
import { LimitsForm, ScoringForm, TeamForm, TemplateEditor } from "@/components/console/SettingsForms";
import { ExportExcel } from "@/components/ExportExcel";
import { defaultText, TEMPLATE_LABEL, TEMPLATES, type Ctx } from "@/lib/email";
import { getNow, getSetting } from "@/lib/settings";
import { fmtWhen } from "@/lib/time";
import { getViewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

/* Placeholder context so the editor shows merge fields, not a real buyer's details. */
const FIELDS = { first: "{first}", agent: "{agent}", estate: "{estate}", area: "{area}", price: 0, slot: "{slot}", slotLong: "{slot}", estateSlug: "kora-gardens" } as unknown as Ctx;

export default async function Settings() {
  const [v, now, limits, weights, bands, templates] = await Promise.all([getViewer(), getNow(), getSetting("limits"), getSetting("weights"), getSetting("bands"), getSetting("templates")]);
  if (v.role === "agent") return <div className="mx-auto max-w-lg py-16 text-center"><h1 className="display text-3xl font-semibold text-plum-800">Settings are for the sales manager</h1><p className="mt-3 text-muted">Switch to Zainab in "Viewing as" to change the rules.</p></div>;
  const canEdit = v.role === "manager";
  const [agents, open, log] = await Promise.all([
    db.select().from(schema.agents).where(eq(schema.agents.role, "agent")).all(),
    db.select({ a: schema.leads.agentId, n: sql<number>`count(*)` }).from(schema.deals).innerJoin(schema.leads, eq(schema.leads.id, schema.deals.leadId)).where(notInArray(schema.deals.stage, ["won", "lost"])).groupBy(schema.leads.agentId).all(),
    db.select().from(schema.auditLog).orderBy(desc(schema.auditLog.at), desc(schema.auditLog.id)).limit(60).all(),
  ]);
  const items = Object.keys(TEMPLATES).map((key) => {
    const d = defaultText(key, FIELDS);
    const c = templates[key];
    return { key, label: TEMPLATE_LABEL[key] ?? key, subject: c?.subject ?? d.subject.replace("₦0", "{price}"), body: c?.body ?? d.body.replace("₦0", "{price}"), custom: !!c };
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHead eyebrow={canEdit ? "Change the rules without a developer" : "Read only for Marketing"} title="Settings" sub="Every change is saved in the audit log below." />
      <div className="grid items-start gap-6 xl:grid-cols-2" data-tour="rules">
        <Card className="p-5"><h2 className="display mb-4 text-xl font-semibold text-plum-800">First-call time limits</h2><LimitsForm limits={limits} canEdit={canEdit} /></Card>
        <Card className="p-5"><h2 className="display text-xl font-semibold text-plum-800">Team</h2><p className="mb-4 text-sm text-muted">Agents who are away are skipped when new leads are shared out. Their current leads stay with them.</p>
          <TeamForm canEdit={canEdit} agents={agents.sort((a, b) => a.order - b.order).map((a) => ({ id: a.id, name: a.name, available: a.available, open: Number(open.find((o) => o.a === a.id)?.n ?? 0) }))} /></Card>
      </div>
      <Card className="p-5"><h2 className="display text-xl font-semibold text-plum-800">Lead scoring</h2><p className="mb-4 text-sm text-muted">Points for each answer on the enquiry form. Changes apply to new enquiries, or to every open lead if you tick the box.</p><ScoringForm weights={weights} bands={bands} canEdit={canEdit} /></Card>
      <Card className="p-5"><h2 className="display text-xl font-semibold text-plum-800">Emails to buyers</h2><p className="mb-4 text-sm text-muted">The wording of every automatic email. The design and unsubscribe link are added for you.</p><TemplateEditor items={items} canEdit={canEdit} /></Card>
      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="display text-xl font-semibold text-plum-800">Audit log</h2>
          {log.length > 0 && <ExportExcel name={`kora-audit-${now.slice(0, 10)}.xlsx`} rows={[["When", "Who", "Area", "What", "Detail"], ...log.map((l) => [l.at.replace("T", " "), l.actor, l.area, l.action, l.detail])]} />}</div>
        <ul className="divide-y divide-line">
          {log.map((l) => <li key={l.id} className="py-3 text-sm"><p><b>{l.actor}</b> {l.action.charAt(0).toLowerCase() + l.action.slice(1)} <span className="rounded-full bg-plum-50 px-2 py-0.5 text-xs font-semibold text-plum-700">{l.area}</span></p><p className="text-muted">{l.detail}</p><p className="text-xs text-muted">{fmtWhen(l.at, now)}</p></li>)}
          {!log.length && <li className="py-6 text-center text-muted">No changes yet.</li>}
        </ul>
      </Card>
    </div>
  );
}
