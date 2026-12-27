"use client";
import { useEffect, useRef } from "react";
import { BarController, BarElement, CategoryScale, Chart, Filler, Legend, LinearScale, LineController, LineElement, PointElement, Tooltip, type ChartConfiguration } from "chart.js";

Chart.register(BarController, BarElement, CategoryScale, LinearScale, LineController, LineElement, PointElement, Tooltip, Legend, Filler);

/* Validated categorical order (colourblind-safe, see the dataviz checks): purple, green, lilac, copper. */
export const SERIES = ["#7446b0", "#749600", "#c08fe0", "#c8662e"];
const INK = "#17131c";
const MUTED = "#625c69";
const GRID = "#ece8f0";
const FONT = "Manrope Variable, system-ui, sans-serif";

function useChart(config: () => ChartConfiguration) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cfg = config();
    cfg.options = { ...cfg.options, animation: reduce ? false : { duration: 900, easing: "easeOutQuart" } };
    const c = new Chart(ref.current, cfg);
    return () => c.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ref;
}

const base = (money = false) => ({
  responsive: true, maintainAspectRatio: false,
  font: { family: FONT },
  plugins: {
    legend: { position: "bottom" as const, labels: { color: INK, font: { family: FONT, size: 12 }, boxWidth: 12, boxHeight: 12, useBorderRadius: true, borderRadius: 3 } },
    tooltip: { backgroundColor: "#160a22", titleFont: { family: FONT, weight: "bold" as const }, bodyFont: { family: FONT }, padding: 10, cornerRadius: 10, callbacks: money ? { label: (c: { dataset: { label?: string }; parsed: { y: number; x: number } }) => `${c.dataset.label ?? ""}: ₦${(((c.parsed.y ?? c.parsed.x) as number) / 1e6).toFixed(1)}m` } : {} },
  },
  scales: {
    x: { grid: { display: false }, ticks: { color: MUTED, font: { family: FONT, size: 11 } }, border: { display: false } },
    y: { grid: { color: GRID }, ticks: { color: MUTED, font: { family: FONT, size: 11 }, precision: 0, ...(money ? { callback: (v: string | number) => `₦${Number(v) / 1e6}m` } : {}) }, border: { display: false }, beginAtZero: true },
  },
});

export function LeadsByWeek({ labels, series }: { labels: string[]; series: { label: string; data: number[] }[] }) {
  const ref = useChart(() => ({
    type: "bar",
    data: { labels, datasets: series.map((s, i) => ({ ...s, backgroundColor: SERIES[i], borderColor: "#ffffff", borderWidth: { top: 2 }, borderRadius: 4, borderSkipped: false, maxBarThickness: 34 })) },
    options: { ...base(), scales: { ...base().scales, x: { ...base().scales.x, stacked: true }, y: { ...base().scales.y, stacked: true } }, plugins: { ...base().plugins, tooltip: { ...base().plugins.tooltip, mode: "index", intersect: false } } },
  }) as ChartConfiguration);
  return <div className="h-64"><canvas ref={ref} role="img" aria-label="Enquiries per week by source" /></div>;
}

export function Funnel({ labels, values }: { labels: string[]; values: number[] }) {
  const ref = useChart(() => ({
    type: "bar",
    data: { labels, datasets: [{ label: "Buyers", data: values, backgroundColor: values.map((_, i) => (i === values.length - 1 ? "#749600" : "#7446b0")), borderRadius: 4, borderSkipped: false, barThickness: 22 }] },
    options: { ...base(), indexAxis: "y", plugins: { ...base().plugins, legend: { display: false } }, scales: { x: { ...base().scales.y, grid: { color: GRID } }, y: { ...base().scales.x, ticks: { color: INK, font: { family: FONT, size: 12, weight: "bold" } } } } },
  }) as ChartConfiguration);
  return <div className="h-64"><canvas ref={ref} role="img" aria-label="Sales funnel: buyers reaching each stage" /></div>;
}

export function MoneyBars({ labels, open, weighted }: { labels: string[]; open: number[]; weighted: number[] }) {
  const ref = useChart(() => ({
    type: "bar",
    data: { labels, datasets: [
      { label: "Open value", data: open, backgroundColor: "#c08fe0", borderRadius: 4, borderSkipped: false, maxBarThickness: 30 },
      { label: "Likely (weighted)", data: weighted, backgroundColor: "#7446b0", borderRadius: 4, borderSkipped: false, maxBarThickness: 30 },
    ] },
    options: { ...base(true), plugins: { ...base(true).plugins, tooltip: { ...base(true).plugins.tooltip, mode: "index", intersect: false } } },
  }) as ChartConfiguration);
  return <div className="h-64"><canvas ref={ref} role="img" aria-label="Open pipeline value and weighted forecast by stage" /></div>;
}

export function SimpleBars({ labels, values, label, color = "#7446b0", horizontal = false }: { labels: string[]; values: number[]; label: string; color?: string; horizontal?: boolean }) {
  const ref = useChart(() => ({
    type: "bar",
    data: { labels, datasets: [{ label, data: values, backgroundColor: color, borderRadius: 4, borderSkipped: false, maxBarThickness: 28 }] },
    options: { ...base(), indexAxis: horizontal ? "y" : "x", plugins: { ...base().plugins, legend: { display: false } }, scales: horizontal ? { x: { ...base().scales.y }, y: { ...base().scales.x, ticks: { color: INK, font: { family: FONT, size: 12 } } } } : base().scales },
  }) as ChartConfiguration);
  return <div className="h-56"><canvas ref={ref} role="img" aria-label={label} /></div>;
}
