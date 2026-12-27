import clsx from "clsx";

const TONES = ["bg-plum-700 text-white", "bg-lime-300 text-plum-950", "bg-plum-200 text-plum-900", "bg-plum-500 text-white", "bg-lime-100 text-plum-800"];
export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name.split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase();
  const tone = TONES[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % TONES.length];
  return <span aria-hidden className={clsx("grid shrink-0 place-items-center rounded-full font-bold", tone)} style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials}</span>;
}

const GRADE = { hot: "bg-lime-400 text-plum-950", warm: "bg-plum-100 text-plum-800", cold: "bg-stone-100 text-muted" } as const;
export function GradePill({ grade, score }: { grade: string; score?: number }) {
  return <span className={clsx("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold", GRADE[grade as keyof typeof GRADE])}>{score !== undefined && <span className="tabular">{score}</span>}{score !== undefined && "·"}{grade[0].toUpperCase() + grade.slice(1)}</span>;
}

const STAGE_TONE: Record<string, string> = { new: "bg-plum-800 text-white", contacted: "bg-plum-100 text-plum-800", booked: "bg-lime-100 text-plum-900", inspected: "bg-lime-200 text-plum-950", offer: "bg-plum-500 text-white", won: "bg-lime-400 text-plum-950", lost: "bg-stone-100 text-muted" };
export function StagePill({ stage, label }: { stage: string; label: string }) {
  return <span className={clsx("inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold", STAGE_TONE[stage])}>{label}</span>;
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  // a Card given its own background (e.g. the dark plum panels) drops the white one, so the text colours stay readable
  const own = /(^|\s)bg-/.test(className ?? "");
  return <section className={clsx("rounded-3xl", own ? "" : "border border-line bg-white", className)}>{children}</section>;
}
export function PageHead({ eyebrow, title, sub, action }: { eyebrow?: string; title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow && <p className="text-sm font-bold uppercase tracking-wider text-lime-700">{eyebrow}</p>}
        <h1 className="display mt-1 text-3xl font-semibold text-plum-800 sm:text-4xl">{title}</h1>
        {sub && <p className="mt-2 max-w-2xl text-ink/70">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
