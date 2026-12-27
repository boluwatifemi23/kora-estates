import { count, desc, eq, isNotNull } from "drizzle-orm";
import { CheckCircle2, CircleAlert, ExternalLink, KeyRound } from "lucide-react";
import { db, schema } from "@/db";
import { SyncButtons } from "@/components/console/SyncButtons";
import { hasToken, portalId, PROPERTIES, STAGE_ID } from "@/lib/hubspot";
import { STAGES } from "@/lib/options";
import { getNow, getSetting } from "@/lib/settings";
import { fmtWhen } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata = { title: "HubSpot sync" };

const OP: Record<string, string> = { upsert_lead: "Create or update buyer", update_contact: "Update contact", update_deal: "Update deal" };
const PILL: Record<string, string> = { ok: "bg-lime-400 text-plum-950", queued: "bg-plum-100 text-plum-800", sending: "bg-plum-100 text-plum-800", failed: "bg-red-100 text-red-800", skipped: "bg-stone-100 text-muted" };
const PILL_LABEL: Record<string, string> = { ok: "Sent", queued: "Queued", sending: "Sending", failed: "Failed", skipped: "Not sent" };

export default async function HubSpotPage() {
  const now = await getNow();
  const connected = hasToken();
  const [rows, counts, contacts, deals, portal, lastPull] = await Promise.all([
    db.select({ s: schema.hubspotSync, name: schema.leads.name }).from(schema.hubspotSync).leftJoin(schema.leads, eq(schema.leads.id, schema.hubspotSync.leadId)).orderBy(desc(schema.hubspotSync.id)).limit(60).all(),
    db.select({ status: schema.hubspotSync.status, n: count() }).from(schema.hubspotSync).groupBy(schema.hubspotSync.status).all(),
    db.select({ n: count() }).from(schema.leads).where(isNotNull(schema.leads.hubspotContactId)).get(),
    db.select({ n: count() }).from(schema.deals).where(isNotNull(schema.deals.hubspotDealId)).get(),
    portalId(),
    getSetting("hubspot_last_pull"),
  ]);
  const c = Object.fromEntries(counts.map((x) => [x.status, x.n])) as Record<string, number>;
  const notSent = (c.failed ?? 0) + (c.skipped ?? 0);
  const link = (kind: "0-1" | "0-3", id: string | null) => (portal && id ? `https://app.hubspot.com/contacts/${portal}/record/${kind}/${id}` : null);
  const nContacts = contacts?.n ?? 0;

  return (
    <div className="flex flex-col gap-6">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-lime-700">CRM connection</p>
          <h1 className="display mt-1 text-4xl font-semibold text-plum-800">HubSpot sync</h1>
          <p className="mt-2 max-w-2xl text-ink/70">Every enquiry is saved here first, then sent to HubSpot as a contact with a deal. Every API call is logged below, so you can see exactly what was sent and what HubSpot answered.</p>
        </div>

        <section className={`flex flex-col gap-5 rounded-3xl p-6 ${connected ? "bg-plum-800 text-white" : "border border-line bg-white"}`}>
          <div className="flex items-start gap-4">
            {connected ? <CheckCircle2 className="shrink-0 text-lime-400" size={28} /> : <KeyRound className="shrink-0 text-plum-500" size={28} />}
            <div className="min-w-0">
              <h2 className="display text-2xl font-semibold">{connected ? "Connected to HubSpot" : "Not connected yet"}</h2>
              {connected ? (
                <p className="mt-1 text-plum-100">{portal ? <>Account {portal}. </> : null}{lastPull ? `Changes last read back ${new Date(lastPull).toLocaleString("en-GB", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" })}.` : "Press Sync now to read changes made in HubSpot."}</p>
              ) : (
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-ink/80">
                  <li>In HubSpot, create a private app (it may be under <b>Legacy apps</b>) with read and write access to contacts and deals, and write access to contact and deal properties.</li>
                  <li>Put its token in <code className="rounded bg-plum-50 px-1.5 py-0.5 text-sm">.env.local</code> as <code className="rounded bg-plum-50 px-1.5 py-0.5 text-sm">HUBSPOT_TOKEN=…</code></li>
                  <li>Run <code className="rounded bg-plum-50 px-1.5 py-0.5 text-sm">npm run hubspot:setup</code>, then restart the app. Anything not sent yet can be retried.</li>
                </ol>
              )}
            </div>
          </div>
          <SyncButtons connected={connected} failed={notSent} />
        </section>

        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-tour="hubspot">
          {[
            [String(c.ok ?? 0), "operations sent"],
            [String((c.queued ?? 0) + (c.sending ?? 0)), "waiting in the queue"],
            [String(notSent), "failed or not sent"],
            [`${nContacts} / 1,000`, "contacts used on the free plan"],
          ].map(([n, l], i) => (
            <div key={l} className="rounded-2xl border border-line bg-white p-4">
              <p className={`display text-3xl font-semibold ${i === 2 && notSent ? "text-danger" : "text-plum-800"}`}>{n}</p>
              <p className="text-sm text-muted">{l}</p>
              {i === 3 && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-plum-50"><div className="h-full rounded-full bg-lime-500" style={{ width: `${Math.min(100, nContacts / 10)}%` }} /></div>}
            </div>
          ))}
        </section>

        <section className="overflow-hidden rounded-3xl border border-line bg-white">
          <div className="flex items-center justify-between gap-3 p-5"><h2 className="display text-2xl font-semibold text-plum-800">Sync log</h2><p className="text-sm text-muted">{deals?.n ?? 0} deals linked</p></div>
          {rows.length === 0 ? (
            <p className="px-5 pb-8 text-muted">Nothing yet. Send an enquiry from the website and it appears here.</p>
          ) : (
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Sync log, scrolls sideways on small screens">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="bg-plum-50 text-xs uppercase tracking-wider text-plum-800"><tr><th className="p-3 pl-5">When</th><th className="p-3">What</th><th className="p-3">Buyer</th><th className="p-3">Result</th><th className="p-3">API calls</th><th className="p-3 pr-5">In HubSpot</th></tr></thead>
                <tbody>
                  {rows.map(({ s, name }) => {
                    const calls = (() => { try { return (JSON.parse(s.payload).calls ?? []) as { method: string; path: string; status: number; ms: number }[]; } catch { return []; } })();
                    const href = link("0-1", s.hubspotId);
                    return (
                      <tr key={s.id} className="border-t border-line align-top">
                        <td className="p-3 pl-5 whitespace-nowrap text-muted">{fmtWhen(s.at, now)}</td>
                        <td className="p-3 font-semibold">{OP[s.op] ?? s.op}</td>
                        <td className="p-3">{name ?? "-"}</td>
                        <td className="p-3">
                          <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${PILL[s.status]}`}>{PILL_LABEL[s.status]}{s.httpStatus ? ` · ${s.httpStatus}` : ""}</span>
                          {s.error && <p className="mt-1 flex max-w-xs items-start gap-1 text-xs text-danger"><CircleAlert size={13} className="mt-px shrink-0" />{s.error}</p>}
                          {s.status === "queued" && s.attempts > 0 && <p className="mt-1 text-xs text-muted">Try {s.attempts + 1} soon</p>}
                        </td>
                        <td className="p-3">
                          {calls.length ? (
                            <details>
                              <summary className="cursor-pointer text-plum-700">{calls.length} {calls.length === 1 ? "call" : "calls"}, {Math.round(s.ms ?? 0)} ms</summary>
                              <ul className="mt-2 space-y-1 font-mono text-[11px] text-muted">{calls.map((x, i) => <li key={i}><b className={x.status >= 400 || x.status === 0 ? "text-danger" : "text-plum-700"}>{x.status || "ERR"}</b> {x.method} {x.path.replace(/\?.*/, "")} · {x.ms} ms</li>)}</ul>
                            </details>
                          ) : <span className="text-muted">-</span>}
                        </td>
                        <td className="p-3 pr-5">{href ? <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-plum-700 hover:underline">Contact {s.hubspotId}<ExternalLink size={13} /></a> : s.hubspotId ? `Contact ${s.hubspotId}` : "-"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-line bg-white p-5">
            <h2 className="display text-xl font-semibold text-plum-800">Pipeline stages</h2>
            <p className="mt-1 text-sm text-muted">HubSpot's free plan has one deal pipeline. Our stages use its stage IDs.</p>
            <table className="mt-4 w-full text-sm"><tbody>
              {STAGES.map((s) => <tr key={s.key} className="border-t border-line"><td className="py-2 font-semibold">{s.label}</td><td className="py-2 text-right font-mono text-xs text-muted">{STAGE_ID[s.key]}</td></tr>)}
            </tbody></table>
          </div>
          <div className="rounded-3xl border border-line bg-white p-5">
            <h2 className="display text-xl font-semibold text-plum-800">Custom properties</h2>
            <p className="mt-1 text-sm text-muted">8 of the 10 the free plan allows. Name, email, phone, amount and stage use HubSpot's own fields.</p>
            <table className="mt-4 w-full text-sm"><tbody>
              {PROPERTIES.map((p) => <tr key={p.name} className="border-t border-line"><td className="py-2 font-semibold">{p.label}</td><td className="py-2 text-right font-mono text-xs text-muted">{p.object === "contacts" ? "contact" : "deal"}.{p.name}</td></tr>)}
            </tbody></table>
          </div>
        </section>
    </div>
  );
}
