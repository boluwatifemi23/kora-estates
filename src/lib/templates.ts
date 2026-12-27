import { naira } from "./money";

/* Approved WhatsApp templates (BR-18). Agents send them from their own phone in one tap. */
export type TemplateCtx = { first: string; agent: string; estate: string; area: string; price: number; slot?: string };
export const WA_TEMPLATES: { key: string; label: string; text: (c: TemplateCtx) => string }[] = [
  { key: "intro", label: "Introduce yourself", text: (c) => `Hello ${c.first}, this is ${c.agent} from Kora Estates. Thank you for your interest in ${c.estate}, ${c.area}. Is now a good time for a quick call?` },
  { key: "brochure", label: "Send the brochure", text: (c) => `Hi ${c.first}, here is the ${c.estate} brochure with the site plan and payment options. Prices start from ${naira(c.price)}. Any questions, just reply here. ${c.agent}, Kora Estates` },
  { key: "invite", label: "Invite to an inspection", text: (c) => `Hi ${c.first}, we run site inspections at ${c.estate} on Saturdays at 10am and 1pm, and Wednesdays at 11am.${c.slot ? ` The next free one is ${c.slot}.` : ""} Shall I book you in? ${c.agent}` },
  { key: "missed", label: "Missed your call", text: (c) => `Hello ${c.first}, I tried to call you about ${c.estate}. When is a good time to talk? ${c.agent}, Kora Estates` },
  { key: "after", label: "After the inspection", text: (c) => `Thank you for coming to see ${c.estate} today, ${c.first}. I'll send the offer and payment plan shortly. ${c.agent}` },
  { key: "offer", label: "Follow up an offer", text: (c) => `Hi ${c.first}, just checking you received the ${c.estate} offer. Happy to talk through the payment plan. ${c.agent}` },
];
export const waLink = (phone: string, text: string) => `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;

export const CALL_OUTCOMES = [
  { key: "interested", label: "Reached: interested", reached: true },
  { key: "later", label: "Reached: call back later", reached: true },
  { key: "not-interested", label: "Reached: not interested", reached: true },
  { key: "no-answer", label: "No answer", reached: false },
  { key: "wrong-number", label: "Wrong number", reached: false },
] as const;
