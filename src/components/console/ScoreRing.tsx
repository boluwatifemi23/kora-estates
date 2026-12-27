"use client";
import { motion } from "motion/react";

export function ScoreRing({ score, grade }: { score: number; grade: string }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  const color = grade === "hot" ? "#aedb17" : grade === "warm" ? "#64408c" : "#a8a29e";
  return (
    <div className="relative h-20 w-20 shrink-0" role="img" aria-label={`Score ${score} out of 100`}>
      <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90">
        <circle cx="36" cy="36" r={r} fill="none" stroke="#f5f1f9" strokeWidth="8" />
        <motion.circle cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - score / 100) }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <span className="display absolute inset-0 grid place-items-center text-2xl font-semibold text-plum-800">{score}</span>
    </div>
  );
}
