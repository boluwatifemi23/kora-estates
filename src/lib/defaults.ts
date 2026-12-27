/* Default rules (BRD RULE-02 to RULE-05). Kept free of database code so the browser can use them too. */
export const DEFAULTS = {
  now: "2027-01-09T09:00",
  weights: { budget: 25, timeline3m: 25, timeline6m: 15, timelineLater: 5, inspection: 20, outright: 15, plan: 8, referral: 10, adsSocial: 5, both: 5 },
  bands: { hot: 70, warm: 40 },
  limits: { hot: 1, warm: 4, cold: 10 }, // working hours; 10 = one working day
  rr_last: "",
  hubspot_portal: "",
  hubspot_last_pull: "",
  email_day: { day: "", n: 0 },
  last_run: { at: "", reminders: 0, reassigned: 0, escalated: 0, emails: 0, inspections: 0 },
  templates: {} as Record<string, { subject: string; body: string }>,
};
