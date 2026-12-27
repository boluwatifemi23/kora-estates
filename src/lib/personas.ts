/* No real logins in the demo: "View as" picks whose console you see. */
export const PERSONAS = [
  { id: "zainab", label: "Zainab Bello", role: "manager", blurb: "Head of Sales: sees every lead and deal, reassigns work" },
  { id: "kunle", label: "Kunle Adeyemi", role: "agent", blurb: "Sales agent: his own queue and deals" },
  { id: "ifeoma", label: "Ifeoma Nwosu", role: "agent", blurb: "Sales agent: her own queue and deals" },
  { id: "tobi", label: "Tobi Akande", role: "marketing", blurb: "Marketing: sees everything, changes nothing" },
] as const;
export type Role = "manager" | "agent" | "marketing";
