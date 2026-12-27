export {};
/* One-time HubSpot setup (FR-11): creates the 8 Kora properties and names the pipeline stages.
   Run after adding HUBSPOT_TOKEN to .env.local:  npm run hubspot:setup */
for (const f of [".env.local", ".env"]) {
  try { process.loadEnvFile(f); } catch {}
}

async function main() {
  const { hubspot, PROPERTIES, STAGE_ID, HubSpotError } = await import("../src/lib/hubspot");
  const { STAGES } = await import("../src/lib/options");
  if (!process.env.HUBSPOT_TOKEN) { console.log("HUBSPOT_TOKEN is not set in .env.local. Add it, then run this again."); process.exit(1); }

  const acct = await hubspot<{ portalId: number }>("GET", "/account-info/v3/details").catch((e) => e as InstanceType<typeof HubSpotError>);
  if (acct instanceof HubSpotError && acct.status === 401) { console.log("HubSpot rejected the token. Copy it again from your private app and update HUBSPOT_TOKEN in .env.local."); process.exit(1); }
  console.log("portalId" in acct ? `Connected to HubSpot account ${acct.portalId}.` : "Connected (couldn't read the account ID, that's fine).");

  console.log("\nProperties (8 of the 10 the free plan allows):");
  for (const p of PROPERTIES) {
    const body = {
      name: p.name, label: p.label, type: p.type, fieldType: p.fieldType,
      groupName: p.object === "contacts" ? "contactinformation" : "dealinformation",
      ...("options" in p ? { options: p.options.map((o, i) => ({ label: o.charAt(0).toUpperCase() + o.slice(1).replace("-", " "), value: o, displayOrder: i })) } : {}),
    };
    try {
      await hubspot("POST", `/crm/v3/properties/${p.object}`, body);
      console.log(`  created  ${p.object}.${p.name}`);
    } catch (e) {
      const err = e as InstanceType<typeof HubSpotError>;
      if (err.status === 409) console.log(`  exists   ${p.object}.${p.name}`);
      else { console.log(`  FAILED   ${p.object}.${p.name}: ${err.message}`); if (err.status === 401 || err.status === 403) process.exit(1); }
    }
  }

  console.log("\nPipeline stages (HubSpot's default deal pipeline):");
  const pipe = await hubspot<{ stages: { id: string; label: string }[] }>("GET", "/crm/v3/pipelines/deals/default");
  for (const s of STAGES) {
    const id = STAGE_ID[s.key];
    const found = pipe.stages.find((x) => x.id === id);
    if (!found) { console.log(`  MISSING  ${id} (for "${s.label}"). Check Settings > Objects > Deals > Pipelines.`); continue; }
    if (found.label === s.label) { console.log(`  ok       ${s.label}`); continue; }
    try {
      await hubspot("PATCH", `/crm/v3/pipelines/deals/default/stages/${id}`, { label: s.label, metadata: { probability: String(s.prob), ...(s.key === "won" || s.key === "lost" ? { isClosed: "true" } : {}) } });
      console.log(`  renamed  "${found.label}" to "${s.label}"`);
    } catch (e) {
      console.log(`  kept     "${found.label}" (couldn't rename: ${(e as Error).message}). Rename it to "${s.label}" in HubSpot if you like; syncing works either way.`);
    }
  }
  console.log("\nDone. Restart the app (npm run dev) and open /console/hubspot.");
}
main().then(() => process.exit(0)).catch((e) => { console.error(e.message ?? e); process.exit(1); });
