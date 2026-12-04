"use client";
import { useState } from "react";
import { Download, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Plan } from "./types";
import { readAI } from "../ai/local";
import { resolveEquipment } from "./store";
import { summaryText } from "./report-data";
export function ReportActions({
  plan,
  print = false,
}: {
  plan: Plan;
  print?: boolean;
}) {
  const [notice, setNotice] = useState(""),
    [fallback, setFallback] = useState("");
  function text() {
    const observations = readAI().observations;
    return (
      summaryText(plan) +
      "\n\nUser-confirmed observations\n" +
      plan.selected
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
    a.download = "ruang-care-plan.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    setNotice("Summary download requested.");
  }
  return (
    <div className="preparation-export print-hidden">
      <Button
        className="w-full"
        disabled={!plan.selected.length}
        onClick={download}
      >
        <Download size={19} aria-hidden />
        Download summary
      </Button>
      <Button
        className="secondary w-full"
        disabled={!plan.selected.length}
        onClick={() => void copy()}
      >
        <Copy size={19} aria-hidden />
        Copy summary
      </Button>
      {print && (
        <button className="secondary w-full" onClick={() => window.print()}>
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
