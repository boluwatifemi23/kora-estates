import { and, count, eq, isNull, lt } from "drizzle-orm";
import { db, schema } from "@/db";
import { ConsoleShell } from "@/components/console/ConsoleShell";
import { getNow } from "@/lib/settings";
import { fmtDay, fmtTime } from "@/lib/time";
import { getViewer } from "@/lib/viewer";
import { runDue } from "@/lib/automation";

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const [v, now] = await Promise.all([getViewer(), getNow()]);
  await runDue(now); // catch up on anything that fell due since the last visit
  const late = await db.select({ n: count() }).from(schema.timers).innerJoin(schema.leads, eq(schema.leads.id, schema.timers.leadId))
    .where(and(isNull(schema.timers.doneAt), lt(schema.timers.dueAt, now), ...(v.role === "agent" ? [eq(schema.leads.agentId, v.id)] : []))).get();
  return (
    <ConsoleShell viewer={v.id} role={v.role} clock={`${fmtDay(now)}, ${fmtTime(now)}`} badges={{ "/console": late?.n ?? 0 }}>
      {children}
    </ConsoleShell>
  );
}
