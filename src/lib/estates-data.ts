/* Four fictional estates. Prices are illustrative only. */
export type Unit = { id: string; label: string; size: string; price: number };
export type EstateSeed = { slug: string; name: string; area: string; kind: "plots" | "homes"; tagline: string; blurb: string; units: Unit[]; features: string[]; distances: [string, number][]; status: string };

export const ESTATES: EstateSeed[] = [
  {
    slug: "kora-gardens", name: "Kora Gardens", area: "Ibeju-Lekki", kind: "plots", status: "Phase 2 selling",
    tagline: "Serviced plots on the Lekki growth corridor",
    blurb: "Dry, fenced and surveyed land a few minutes from the Lekki-Epe Expressway, with paved roads and drainage already in. Build now or hold while the free trade zone grows around you.",
    units: [
      { id: "300", label: "Standard plot", size: "300 sqm", price: 18_500_000 },
      { id: "450", label: "Large plot", size: "450 sqm", price: 26_000_000 },
      { id: "600", label: "Full plot", size: "600 sqm", price: 33_500_000 },
    ],
    features: ["Perimeter fence and gatehouse", "Paved roads with drainage", "Dedicated power line", "Allocation within 30 days of full payment"],
    distances: [["Lekki-Epe Expressway", 4], ["Lekki Free Trade Zone", 15], ["Eleko Beach", 12]],
  },
  {
    slug: "kora-bay", name: "Kora Bay", area: "Epe", kind: "plots", status: "Selling now",
    tagline: "Lagoon-side land at an early price",
    blurb: "Quiet plots near the Epe lagoon front, priced for first-time land buyers. A short drive to Epe town and the expressway, with a clear path from deposit to allocation.",
    units: [
      { id: "300", label: "Standard plot", size: "300 sqm", price: 9_500_000 },
      { id: "500", label: "Corner plot", size: "500 sqm", price: 15_000_000 },
    ],
    features: ["Lagoon views on the east side", "Survey plan for every plot", "Security from day one", "Flexible 12-month plan"],
    distances: [["Lagoon front", 2], ["Epe town", 8], ["Lekki-Epe Expressway", 10]],
  },
  {
    slug: "kora-heights", name: "Kora Heights", area: "Ajah", kind: "homes", status: "Last 12 units",
    tagline: "Finished family homes, ready in Ajah",
    blurb: "Three and four-bedroom homes in a gated close, finished to a high standard with fitted kitchens, solar backup and parking for two cars. Move in within weeks of payment.",
    units: [
      { id: "3t", label: "3-bed terrace", size: "210 sqm", price: 78_000_000 },
      { id: "4t", label: "4-bed terrace duplex", size: "260 sqm", price: 95_000_000 },
      { id: "4s", label: "4-bed semi-detached", size: "320 sqm", price: 120_000_000 },
    ],
    features: ["Fitted kitchen and wardrobes", "Solar backup and inverter", "Two parking spaces per home", "24-hour gated security"],
    distances: [["Ajah roundabout", 6], ["Lekki Phase 1", 25], ["Schools and hospital", 5]],
  },
  {
    slug: "kora-court", name: "Kora Court", area: "Sangotedo", kind: "homes", status: "Off-plan, completion 2028",
    tagline: "Modern apartments, bought off-plan",
    blurb: "Two and three-bedroom apartments with a pool, gym and shared workspace. Lock in today's price with a deposit and spread the rest while the building rises.",
    units: [
      { id: "2b", label: "2-bed apartment", size: "110 sqm", price: 52_000_000 },
      { id: "3b", label: "3-bed apartment", size: "145 sqm", price: 65_000_000 },
    ],
    features: ["Pool, gym and co-working lounge", "Lifts and backup power", "Monthly construction updates", "Lock in today's price"],
    distances: [["Sangotedo market", 5], ["Ajah roundabout", 12], ["Lekki-Epe Expressway", 3]],
  },
];

export const AGENTS = [
  { id: "zainab", name: "Zainab Bello", role: "manager", phone: "+2348010000101", email: "zainab@kora.example" },
  { id: "kunle", name: "Kunle Adeyemi", role: "agent", phone: "+2348010000102", email: "kunle@kora.example" },
  { id: "ifeoma", name: "Ifeoma Nwosu", role: "agent", phone: "+2348010000103", email: "ifeoma@kora.example" },
  { id: "seun", name: "Seun Ogundipe", role: "agent", phone: "+2348010000104", email: "seun@kora.example" },
  { id: "halima", name: "Halima Yusuf", role: "agent", phone: "+2348010000105", email: "halima@kora.example" },
  { id: "tobi", name: "Tobi Akande", role: "marketing", phone: "+2348010000106", email: "tobi@kora.example" },
] as const;
