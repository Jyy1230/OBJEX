"use client";
import { useState } from "react";
import { Download, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Plan } from "./types";
import { readAI } from "../ai/local";
import { resolveEquipment } from "./store";
import { equipmentReportPlan, reportFileStem } from "./report-scope";
import { summaryText } from "./report-data";
export function ReportActions({
  plan,
  print = false,
  equipmentId,
}: {
  plan: Plan;
  print?: boolean;
  equipmentId?: string;
}) {
  const [notice, setNotice] = useState(""),
    [fallback, setFallback] = useState(""),
    [preparingPrint, setPreparingPrint] = useState(false);
  const id =
    equipmentId ?? (plan.selected.length === 1 ? plan.selected[0] : undefined);
  const scoped = equipmentReportPlan(plan, id);
  const item = id && scoped ? resolveEquipment(scoped, id) : undefined;
  function text() {
    const observations = readAI().observations;
    return (
      summaryText(plan, undefined, id) +
      "\n\nUser-confirmed observations\n" +
      (scoped?.selected ?? [])
        .flatMap((id) =>
          (observations[id]?.items ?? []).map(
            (item) => `${resolveEquipment(plan, id)?.name ?? id}: ${item}`,
          ),
        )
        .join("\n")
    );
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(text());
      setFallback("");
      setNotice("Summary copied. Share it with your supplier or care team.");
    } catch {
      setFallback(text());
      setNotice(
        "Clipboard unavailable. Select and copy below, or download your summary.",
      );
    }
  }
  function download() {
    const url = URL.createObjectURL(
        new Blob([text()], { type: "text/plain;charset=utf-8" }),
      ),
      a = document.createElement("a");
    a.href = url;
    a.download = `${reportFileStem(item!.name, id!)}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    setNotice("Summary download requested.");
  }
  async function printReport() {
    if (preparingPrint) return;
    setPreparingPrint(true);
    try {
      await document.fonts.ready;
      await Promise.all(
        Array.from(
          document.querySelectorAll<HTMLImageElement>(
            ".equipment-print-report img",
          ),
          (image) => image.decode().catch(() => undefined),
        ),
      );
      window.print();
    } finally {
      setPreparingPrint(false);
    }
  }
  if (!scoped || !item) return null;
  return (
    <div className="preparation-export print-hidden">
      <Button className="w-full" disabled={!scoped} onClick={download}>
        <Download size={19} aria-hidden />
        Download summary
      </Button>
      <Button
        className="secondary w-full"
        disabled={!scoped}
        onClick={() => void copy()}
      >
        <Copy size={19} aria-hidden />
        Copy summary
      </Button>
      {print && (
        <button
          className="secondary w-full"
          disabled={preparingPrint}
          onClick={() => void printReport()}
        >
          Print / Save as PDF
        </button>
      )}
      {notice && <p role="status">{notice}</p>}
      {fallback && (
        <label>
          Summary to copy
          <textarea
            className="field min-h-64"
            readOnly
            value={fallback}
            onFocus={(e) => e.target.select()}
          />
        </label>
      )}
    </div>
  );
}
