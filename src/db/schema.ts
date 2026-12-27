import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

/* Times are Lagos wall-clock strings, e.g. "2027-01-09T09:00". Money is whole naira. */

export const estates = sqliteTable("estates", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  area: text("area").notNull(),
  kind: text("kind", { enum: ["plots", "homes"] }).notNull(),
  tagline: text("tagline").notNull(),
  blurb: text("blurb").notNull(),
  fromPrice: integer("from_price").notNull(),
  units: text("units").notNull(), // JSON: [{ id, label, size, price }]
  features: text("features").notNull(), // JSON: string[]
  distances: text("distances").notNull(), // JSON: [label, minutes][]
  status: text("status").notNull(), // e.g. "Selling now", "Last phase"
  order: integer("order").notNull(),
});

export const agents = sqliteTable("agents", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  role: text("role", { enum: ["manager", "agent", "marketing"] }).notNull(),
  available: integer("available", { mode: "boolean" }).notNull().default(true),
  order: integer("order").notNull(),
});

export const leads = sqliteTable("leads", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone").notNull(),
  estate: text("estate").notNull(),
  unit: text("unit"),
  budget: text("budget").notNull(), // band key, see lib/options
  timeline: text("timeline").notNull(),
  payment: text("payment").notNull(),
  wantsInspection: integer("wants_inspection", { mode: "boolean" }).notNull().default(false),
  message: text("message").notNull().default(""),
  source: text("source").notNull(), // ads | referral | social | direct
  utm: text("utm").notNull().default("{}"),
  score: integer("score").notNull(),
  scoreParts: text("score_parts").notNull(), // JSON: [label, points][]
  grade: text("grade", { enum: ["hot", "warm", "cold"] }).notNull(),
  agentId: text("agent_id"),
  moves: integer("moves").notNull().default(0),
  firstCallAt: text("first_call_at"),
  optedOut: integer("opted_out", { mode: "boolean" }).notNull().default(false),
  hubspotContactId: text("hubspot_contact_id"),
  origin: text("origin", { enum: ["demo", "live"] }).notNull(),
  enquiries: integer("enquiries").notNull().default(1),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const deals = sqliteTable("deals", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  leadId: integer("lead_id").notNull(),
  estate: text("estate").notNull(),
  stage: text("stage", { enum: ["new", "contacted", "booked", "inspected", "offer", "won", "lost"] }).notNull(),
  amount: integer("amount").notNull(),
  plan: text("plan").notNull(),
  lostReason: text("lost_reason"),
  hubspotDealId: text("hubspot_deal_id"),
  stageChangedAt: text("stage_changed_at").notNull(),
  createdAt: text("created_at").notNull(),
  closedAt: text("closed_at"),
});

export const activities = sqliteTable("activities", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  leadId: integer("lead_id").notNull(),
  kind: text("kind").notNull(), // enquiry | call | whatsapp | email | note | stage | assign | reminder | inspection
  by: text("by").notNull(),
  note: text("note").notNull().default(""),
  at: text("at").notNull(),
});

export const timers = sqliteTable("timers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  leadId: integer("lead_id").notNull(),
  rule: text("rule").notNull(),
  dueAt: text("due_at").notNull(),
  doneAt: text("done_at"),
});

export const enrolments = sqliteTable("enrolments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  leadId: integer("lead_id").notNull(),
  sequence: text("sequence").notNull(),
  step: integer("step").notNull().default(0),
  nextAt: text("next_at"),
  stoppedReason: text("stopped_reason"),
});

export const messages = sqliteTable("messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  leadId: integer("lead_id").notNull(),
  channel: text("channel", { enum: ["email", "whatsapp"] }).notNull(),
  template: text("template").notNull(),
  subject: text("subject").notNull().default(""),
  body: text("body").notNull(),
  to: text("to").notNull(),
  status: text("status", { enum: ["sent", "shown", "held", "failed"] }).notNull(),
  at: text("at").notNull(),
});

export const slots = sqliteTable("slots", {
  id: text("id").primaryKey(), // "2027-01-09T10:00"
  capacity: integer("capacity").notNull().default(8),
});

export const inspections = sqliteTable("inspections", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  leadId: integer("lead_id").notNull(),
  dealId: integer("deal_id").notNull(),
  estate: text("estate").notNull(),
  at: text("at").notNull(),
  guests: integer("guests").notNull().default(1),
  status: text("status", { enum: ["booked", "attended", "noshow", "cancelled"] }).notNull(),
});

export const hubspotSync = sqliteTable("hubspot_sync", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  op: text("op").notNull(),
  leadId: integer("lead_id"),
  payload: text("payload").notNull().default("{}"),
  status: text("status", { enum: ["queued", "sending", "ok", "failed", "skipped"] }).notNull(),
  attempts: integer("attempts").notNull().default(0),
  nextTry: text("next_try"),
  httpStatus: integer("http_status"),
  hubspotId: text("hubspot_id"),
  ms: real("ms"),
  error: text("error"),
  at: text("at").notNull(),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const auditLog = sqliteTable("audit_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  actor: text("actor").notNull(),
  area: text("area").notNull(),
  action: text("action").notNull(),
  detail: text("detail").notNull().default(""),
  at: text("at").notNull(),
});
