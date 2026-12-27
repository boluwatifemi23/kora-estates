"use client";
import { motion } from "motion/react";

/* A short burst of plum and lime squares. Purely decorative. */
export function Confetti() {
  const bits = Array.from({ length: 26 }, (_, i) => i);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-24 z-30 flex justify-center">
      {bits.map((i) => {
        const x = (i % 2 ? 1 : -1) * (40 + ((i * 53) % 420));
        return (
          <motion.span key={i} className="absolute h-2.5 w-2.5 rounded-[3px]" style={{ background: i % 3 ? "#c6f432" : "#64408c" }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }} animate={{ x, y: [0, -120 - (i % 5) * 30, 520], opacity: [1, 1, 0], rotate: 360 + i * 40 }}
            transition={{ duration: 2.4, ease: "easeOut", delay: (i % 6) * 0.03 }} />
        );
      })}
    </div>
  );
}
