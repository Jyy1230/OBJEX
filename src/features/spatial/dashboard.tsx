"use client";
import { ResumeSpaceCheck } from "./resume-space-check";
import { planningFacts } from "./planning-facts";
import { ChevronDown } from "lucide-react";
import { AISummary } from "../ai/summary";
import { useState } from "react";
import Link from "next/link";
import { Button, primaryActionClass } from "@/components/ui/button";
import { Metrics, Disclosure, Badge } from "../planning/visual-ui";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { assetForEquipment, contextPath } from "../planning/assets";
import { usePlan } from "./use-plan";
import { planningProgress, legacyChecks } from "./readiness";
import { summaryText } from "./report-data";
import { Status, PlanningLinks } from "./ui";
export function MyPlan() {
  const { plan, ready, update, warning, saved } = usePlan();
  const [notice, setNotice] = useState(""),
    [copyFallback, setCopyFallback] = useState("");
  const progress = planningProgress(plan);
  const facts = planningFacts(plan);
  async function copy() {
    const text = summaryText(plan);
    try {
      await navigator.clipboard.writeText(text);
      setCopyFallback("");
      setNotice("Summary copied. Share it with your supplier or care team.");
    } catch {
      setCopyFallback(text);
      setNotice(
        "Clipboard unavailable. Select and copy below, or download your summary.",
      );
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([summaryText(plan)], { type: "text/plain;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "ruang-care-plan.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    setNotice("Summary download requested.");
  }
  if (!ready) return <p role="status">Loading your plan…</p>;
  return (
    <>
      <p className="eyebrow">HOME CARE PREPARATION</p>
      <h1 className="text-h1 font-semibold">My Plan</h1>
      <p className="mt-2 text-small text-muted">
        Your measurements, choices and remaining preparation steps.
      </p>
      <p className="safety-note my-4">
        Planning progress is not a safety score, clinical readiness score or
        medical clearance. Checked means planning information is available, not
        that equipment is safe or suitable.
      </p>
      <section className="panel mb-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-h3 font-semibold">Planning progress</h2>
          <Badge>
            {progress.completed}/{progress.total} handled
          </Badge>
        </div>
        <div
          role="progressbar"
          aria-label="Planning progress"
          aria-valuenow={progress.completed}
          aria-valuemin={0}
          aria-valuemax={progress.total || 1}
          className="mt-4 h-2 overflow-hidden rounded-full bg-[#E9EFE8]"
        >
          <div
            className="checklist-progress h-full bg-accent"
            style={{
              width: `${progress.total ? (progress.completed / progress.total) * 100 : 0}%`,
            }}
          />
        </div>
        <p className="mt-2 text-caption text-muted">
          Includes automatically recorded steps, manual confirmations and
          explicitly not-applicable optional steps. AR is never required.
        </p>
      </section>
      {facts.issues.length > 0 && (
        <section className="panel mb-5">
          <h2 className="text-h3 font-semibold">Needs attention</h2>
          <ul className="mt-3 space-y-3 text-small">
            {facts.issues.map((issue) => (
              <li key={issue.id}>
                {issue.text}{" "}
                <Link
                  className="inline-flex min-h-11 items-center text-accent underline"
                  href={issue.action.href}
                >
                  {issue.action.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!progress.entries.length ? (
        <section className="panel text-center">
          <h2 className="text-h3 font-semibold">
            Start with one piece of equipment.
          </h2>
          <p className="my-3 text-small text-muted">
            Choose an example, or add your own measured equipment. No 3D model
            is needed.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link className={primaryActionClass} href="/equipment">
              Explore equipment
            </Link>
            <Link className="secondary" href="/equipment/custom">
              Add custom equipment
            </Link>
          </div>
        </section>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          {progress.entries.map((e) => {
            const item = e.equipment!,
              m = plan.measurements[item.id],
              optional = plan.optional[item.id] ?? {};
            return (
              <section key={item.id} className="panel">
                <div className="flex items-center gap-3">
                  <EquipmentThumbnail
                    id={item.id}
                    image={item.referenceImage}
                    name={item.custom ? item.name : undefined}
                  />
                  <div className="min-w-0">
                    <h2 className="text-h3 font-semibold">{item.name}</h2>
                    <p className="mt-1 text-caption text-muted">
                      {item.category} ·{" "}
                      {item.custom
                        ? "Your equipment"
                        : "Example catalogue equipment"}
                    </p>
                    <Status
                      text={e.status}
                      tone={
                        e.status === "Checked"
                          ? "success"
                          : e.status === "Review required"
                            ? "error"
                            : "review"
                      }
                    />
                  </div>
                </div>
                {plan.preferred === item.id && (
                  <p className="mt-3">
                    <Badge>Preferred option</Badge>
                  </p>
                )}
                <Metrics
                  values={[
                    ["Width", m?.width ? `${m.width} cm` : "Unknown"],
                    ["Depth", m?.depth ? `${m.depth} cm` : "Unknown"],
                    ["Height", m?.height ? `${m.height} cm` : "Unknown"],
                  ]}
                />
                <dl className="space-y-2 text-small">
                  <div className="flex justify-between gap-3">
                    <dt>Footprint</dt>
                    <dd>
                      {e.space
                        ? e.space.footprintFits
                          ? "Fits"
                          : "Does not fit"
                        : "Measurements needed"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>Selected allowances</dt>
                    <dd>
                      {optional.allowances === "na"
                        ? "Not applicable"
                        : e.space?.advanced
                          ? e.space.reviewed
                            ? e.space.allowanceFits
                              ? "Fit"
                              : "Do not fit"
                            : "Review required"
                          : "Basic footprint only"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>Doorway</dt>
                    <dd>
                      {optional.doorway === "na"
                        ? "Not applicable"
                        : e.door.state}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>3D model</dt>
                    <dd>
                      {assetForEquipment(item.id)?.model
                        ? "Matching model available"
                        : "No stored matching model"}
                    </dd>
                  </div>
                </dl>
                <Link
                  href={
                    facts.entries.find((f) => f.id === item.id)?.issues[0]
                      ?.action.href ?? "/report"
                  }
                  className="text-action mt-3"
                >
                  {facts.entries.find((f) => f.id === item.id)?.issues[0]
                    ?.action.label ?? "View report"}{" "}
                  →
                </Link>
                <details
                  id={`preparation-${item.id}`}
                  className="disclosure mt-5"
                >
                  <summary>
                    Preparation checklist
                    <span className="ml-auto text-caption text-muted">
                      {e.completed}/{e.total}
                    </span>
                    <ChevronDown
                      size={17}
                      className="disclosure-chevron shrink-0"
                      aria-hidden="true"
                    />
                  </summary>
                  <ul className="mt-2">
                    {e.steps.map((step) => (
                      <li
                        key={step.id}
                        className="checklist-item border-b border-border py-3 text-small"
                      >
                        {step.kind === "manual" ? (
                          <label className="flex min-h-11 items-start gap-3">
                            <input
                              type="checkbox"
                              checked={step.state === "complete"}
                              onChange={(event) =>
                                update({
                                  ...plan,
                                  preparation: {
                                    ...plan.preparation,
                                    [item.id]: {
                                      ...plan.preparation[item.id],
                                      [step.id]: event.target.checked,
                                    },
                                  },
                                })
                              }
                            />
                            <span>
                              {step.label}
                              <span className="block text-caption text-muted">
                                Manual confirmation
                              </span>
                            </span>
                          </label>
                        ) : (
                          <div className="flex items-start justify-between gap-2">
                            <span>
                              {step.label}
                              <span className="block text-caption text-muted">
                                {step.kind === "automatic"
                                  ? "Automatic from saved inputs"
                                  : "Optional planning step"}
                              </span>
                            </span>
                            <span className="shrink-0 text-caption font-medium">
                              {step.state === "complete"
                                ? "Recorded"
                                : step.state === "na"
                                  ? "N/A"
                                  : "Pending"}
                            </span>
                          </div>
                        )}
                        {step.kind === "optional" && (
                          <button
                            type="button"
                            className="mt-1 min-h-11 text-caption text-accent underline"
                            onClick={() => {
                              const flags = { ...optional };
                              const key = step.id as "doorway" | "allowances";
                              if (flags[key] === "na") delete flags[key];
                              else flags[key] = "na";
                              update({
                                ...plan,
                                optional: {
                                  ...plan.optional,
                                  [item.id]: flags,
                                },
                              });
                            }}
                          >
                            {optional[step.id as "doorway" | "allowances"] ===
                            "na"
                              ? "Restore optional step"
                              : "Mark not applicable"}
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </details>
                <ResumeSpaceCheck id={item.id} saved={m ?? {}} />
                <PlanningLinks id={item.id} />
                {item.custom && item.id !== "custom" && (
                  <Link
                    className="mt-2 inline-flex min-h-11 text-small text-accent"
                    href={contextPath("/equipment/custom", item.id)}
                  >
                    Edit custom equipment →
                  </Link>
                )}
                <button
                  type="button"
                  className="mt-2 block min-h-11 text-small text-muted underline"
                  onClick={() =>
                    update({
                      ...plan,
                      selected: plan.selected.filter((id) => id !== item.id),
                      preferred:
                        plan.preferred === item.id ? undefined : plan.preferred,
                    })
                  }
                >
                  Remove from plan
                </button>
              </section>
            );
          })}
        </div>
      )}
      {plan.selected.length > 0 && <AISummary compact plan={plan} />}
      <div className="action-row mt-5 flex flex-wrap gap-3">
        <Link className={primaryActionClass} href="/report">
          View report
        </Link>
        <Button
          className="secondary"
          disabled={!progress.entries.length}
          onClick={() => void copy()}
        >
          Copy summary
        </Button>
        <button
          className="secondary disabled:opacity-50"
          disabled={!progress.entries.length}
          onClick={download}
        >
          Download summary
        </button>
      </div>
      <Disclosure title="Earlier saved checklist answers">
        <p>
          Earlier global confirmations are preserved. They do not replace
          measured equipment dimensions or new doorway checks.
        </p>
        {legacyChecks.map((c) => (
          <label key={c} className="flex min-h-11 items-start gap-3 py-2">
            <input
              type="checkbox"
              checked={plan.checklist.includes(c)}
              onChange={(e) =>
                update({
                  ...plan,
                  checklist: e.target.checked
                    ? [...plan.checklist, c]
                    : plan.checklist.filter((x) => x !== c),
                })
              }
            />
            {c}
          </label>
        ))}
      </Disclosure>
      {saved > 0 && !warning && (
        <p
          role="status"
          className="saved-feedback mt-4 text-small text-success"
        >
          Plan saved on this device
        </p>
      )}
      {warning && (
        <p role="alert" className="mt-4 text-small text-error">
          {warning}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-4 text-small">
          {notice}
        </p>
      )}
      {copyFallback && (
        <label className="mt-4 block text-small">
          Summary to copy
          <textarea
            className="field min-h-64"
            readOnly
            value={copyFallback}
            onFocus={(e) => e.target.select()}
          />
        </label>
      )}
      <p className="mt-4 text-caption text-muted">
        Private to this browser. Custom reference thumbnails are stored locally;
        GLB files and credentials are not.
      </p>
    </>
  );
}
