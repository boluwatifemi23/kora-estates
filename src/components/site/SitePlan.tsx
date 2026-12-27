"use client";
import { motion } from "motion/react";
import { useMemo } from "react";

/* Drawn site plans instead of stock photos: each estate gets its own plan.
   Plots pop in, a few "available" plots glow lime. Decorative only. */

type Variant = "kora-gardens" | "kora-bay" | "kora-heights" | "kora-court" | "hero";

function rng(seed: number) {
  return () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
}

export function SitePlan({ variant, dark = true, className = "", animate = true }: { variant: Variant; dark?: boolean; className?: string; animate?: boolean }) {
  const bg = dark ? "#1f0f2f" : "#f5f1f9";
  const road = dark ? "#3a1f55" : "#e6dcf0";
  const plot = dark ? "#2b1640" : "#ffffff";
  const stroke = dark ? "#4d2b6f" : "#cdbbe0";
  const sold = dark ? "#3a1f55" : "#e6dcf0";
  const seed = { "kora-gardens": 3, "kora-bay": 7, "kora-heights": 11, "kora-court": 17, hero: 23 }[variant];

  const plots = useMemo(() => {
    const r = rng(seed);
    const out: { x: number; y: number; w: number; h: number; state: "free" | "sold" | "glow" }[] = [];
    const cols = variant === "kora-bay" ? 6 : 7;
    const blocks = [
      [24, 26], [24, 118], [24, 210],
    ];
    const maxX = variant === "kora-bay" ? 270 : 376;
    for (const [bx, by] of blocks) {
      for (let c = 0; c < cols; c++) {
        for (let row = 0; row < 2; row++) {
          const w = 40;
          const h = 30;
          const x = bx + c * (w + 8) + (c >= Math.ceil(cols / 2) ? 18 : 0);
          if (x + w > maxX) continue;
          const v = r();
          out.push({ x, y: by + row * (h + 6), w, h, state: v < 0.12 ? "glow" : v < 0.55 ? "sold" : "free" });
        }
      }
    }
    return out;
  }, [seed, variant]);

  const pop = (i: number) =>
    animate
      ? { initial: { opacity: 0, scale: 0.6 }, animate: { opacity: 1, scale: 1 }, transition: { delay: 0.15 + i * 0.018, type: "spring" as const, stiffness: 260, damping: 18 } }
      : {};

  return (
    <svg viewBox="0 0 400 300" className={className} role="img" aria-label="Illustrated site plan" preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="300" fill={bg} />
      {/* roads */}
      <rect x="0" y="96" width="400" height="14" fill={road} />
      <rect x="0" y="188" width="400" height="14" fill={road} />
      <rect x={variant === "kora-bay" ? 150 : 190} y="0" width="14" height="300" fill={road} />
      <g stroke={dark ? "#64408c" : "#a98bc9"} strokeWidth="1" strokeDasharray="6 6" opacity="0.7">
        <line x1="0" y1="103" x2="400" y2="103" />
        <line x1="0" y1="195" x2="400" y2="195" />
      </g>

      {variant === "kora-bay" && (
        <g>
          <path d="M282 0 C300 60 270 120 300 180 C320 230 300 270 310 300 L400 300 L400 0 Z" fill={dark ? "#2b1f5c" : "#dfe7fb"} />
          {[40, 90, 140, 190, 240].map((y, i) => (
            <motion.path key={y} d={`M318 ${y} q8 -6 16 0 t16 0 t16 0`} fill="none" stroke={dark ? "#8460aa" : "#a98bc9"} strokeWidth="1.5" strokeLinecap="round"
              animate={animate ? { x: [0, 6, 0] } : undefined} transition={{ duration: 4, repeat: Infinity, delay: i * 0.4, ease: "easeInOut" }} />
          ))}
          <text x="345" y="290" fontSize="9" fill={dark ? "#a98bc9" : "#64408c"} fontFamily="Manrope Variable, sans-serif" textAnchor="middle">lagoon</text>
        </g>
      )}

      {(variant === "kora-gardens" || variant === "kora-bay" || variant === "hero") &&
        plots.map((p, i) => (
          <motion.rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} rx="4"
            fill={p.state === "glow" ? "#c6f432" : p.state === "sold" ? sold : plot}
            stroke={p.state === "glow" ? "#c6f432" : stroke} strokeWidth="1"
            style={{ transformOrigin: `${p.x + p.w / 2}px ${p.y + p.h / 2}px`, transformBox: "fill-box" }}
            {...pop(i)}
          />
        ))}

      {variant === "kora-heights" &&
        [26, 118, 210].map((by, b) =>
          Array.from({ length: 6 }).map((_, i) => {
            const x = 22 + i * 58 + (i >= 3 ? 20 : 0);
            const glow = (b * 6 + i) % 5 === 2;
            return (
              <motion.g key={`${b}-${i}`} {...pop(b * 6 + i)} style={{ transformOrigin: `${x + 22}px ${by + 34}px`, transformBox: "fill-box" }}>
                <rect x={x} y={by + 22} width="46" height="44" rx="3" fill={glow ? "#c6f432" : plot} stroke={glow ? "#c6f432" : stroke} />
                <path d={`M${x - 3} ${by + 24} L${x + 23} ${by + 4} L${x + 49} ${by + 24} Z`} fill={glow ? "#aedb17" : sold} stroke={glow ? "#aedb17" : stroke} />
                <rect x={x + 18} y={by + 46} width="10" height="20" fill={glow ? "#2b1640" : stroke} opacity="0.7" />
              </motion.g>
            );
          }),
        )}

      {variant === "kora-court" &&
        [0, 1, 2].map((t) => {
          const x = 40 + t * 118;
          const h = [210, 250, 180][t];
          const y = 280 - h;
          return (
            <motion.g key={t} initial={animate ? { opacity: 0, y: 30 } : undefined} animate={animate ? { opacity: 1, y: 0 } : undefined} transition={{ delay: 0.2 + t * 0.15, type: "spring", stiffness: 120, damping: 16 }}>
              <rect x={x} y={y} width="86" height={h} rx="6" fill={plot} stroke={stroke} />
              {Array.from({ length: Math.floor((h - 20) / 22) }).map((_, r) =>
                [0, 1, 2].map((c) => {
                  const lit = (r * 3 + c + t) % 7 === 0;
                  return <rect key={`${r}-${c}`} x={x + 12 + c * 24} y={y + 12 + r * 22} width="14" height="12" rx="2" fill={lit ? "#c6f432" : sold} />;
                }),
              )}
            </motion.g>
          );
        })}

      {/* trees */}
      {(variant !== "kora-court" ? [[180, 50], [212, 150], [176, 244], [372, 150]] : [[20, 270], [380, 270], [150, 276], [272, 276]]).map(([x, y], i) =>
        variant === "kora-bay" && x > 280 ? null : <circle key={i} cx={x} cy={y} r="6" fill={dark ? "#4a6800" : "#d6f86a"} opacity="0.9" />,
      )}
    </svg>
  );
}
