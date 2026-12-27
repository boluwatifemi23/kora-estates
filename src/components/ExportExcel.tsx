"use client";
import { useState } from "react";
import { Download, Loader2 } from "lucide-react";

/** Downloads rows as a real .xlsx file, with a plum header row. */
export function ExportExcel({ rows, name, label = "Export to Excel" }: { rows: (string | number)[][]; name: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      const { default: writeExcelFile } = await import("write-excel-file/browser");
      const [head, ...body] = rows;
      const data = [
        head.map((h) => ({ value: String(h), fontWeight: "bold" as const, backgroundColor: "#2B1640", color: "#FFFFFF" })),
        ...body.map((r) => r.map((c) => (typeof c === "number" ? { value: c, type: Number } : { value: String(c ?? "") }))),
      ];
      await writeExcelFile(data as never, { columns: head.map((h, i) => ({ width: Math.min(48, Math.max(String(h).length, ...body.map((r) => String(r[i] ?? "").length)) + 2) })), stickyRowsCount: 1 } as never).toFile(name);
    } finally { setBusy(false); }
  };
  return (
    <button onClick={go} disabled={busy} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold transition hover:border-plum-300 disabled:opacity-60">
      {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}{busy ? "Preparing…" : label}
    </button>
  );
}
