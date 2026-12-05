"use client";
import Link from "next/link";
import { useState } from "react";
import { Button, primaryActionClass } from "@/components/ui/button";
import type { Plan } from "./types";
import { resolveEquipment } from "./store";
export function ReportSelector({
  plan,
  ai = false,
}: {
  plan: Plan;
  ai?: boolean;
}) {
  const [id, setId] = useState("");
  return (
    <section className="report-selector panel">
      <h1 className="text-h1 font-semibold">
        {ai
          ? "Choose equipment for an AI summary"
          : "Choose equipment for your report"}
      </h1>
      <label className="block">
        Saved equipment
        <select
          className="field"
          aria-label="Report equipment"
          value={id}
          onChange={(e) => setId(e.target.value)}
        >
          <option value="">Select one equipment item</option>
          {plan.selected
            .filter((x) => resolveEquipment(plan, x))
            .map((x) => (
              <option value={x} key={x}>
                {resolveEquipment(plan, x)!.name}
              </option>
            ))}
        </select>
      </label>
      {id ? (
        <Link
          className={primaryActionClass}
          href={
            ai
              ? `/my-plan?view=summary&equipment=${encodeURIComponent(id)}`
              : `/report?equipment=${encodeURIComponent(id)}`
          }
        >
          {ai ? "Continue" : "View report"}
        </Link>
      ) : (
        <Button disabled>{ai ? "Continue" : "View report"}</Button>
      )}
      <Link className="secondary" href="/my-plan">
        Back to My Plan
      </Link>
    </section>
  );
}
