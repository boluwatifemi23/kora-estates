import Link from "next/link";

export function Mark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="16" fill="#c6f432" />
      <path d="M18 46V18h7v11l11-11h9L32 31l14 15h-9l-12-13v13z" fill="#2b1640" />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Kora Estates home">
      <Mark />
      <span className={`display text-xl font-semibold ${light ? "text-white" : "text-plum-800"}`}>Kora Estates</span>
    </Link>
  );
}
