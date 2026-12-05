import Link from "next/link";
import Image from "next/image";
import {
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  ClipboardCheck,
  DoorOpen,
  Ruler,
  CircleHelp,
} from "lucide-react";
import { planningFacts, type PlanningIssue } from "./planning-facts";
import { readiness } from "./readiness";
import type { Plan } from "./types";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { displayCm } from "./workflow";
export {
  preparationPath,
  preparationIssueHref,
  preparationStepHref,
} from "./preparation-navigation";
import {
  preparationPath,
  preparationIssueHref,
} from "./preparation-navigation";
export function PreparationProgress({
  completed,
  total,
  label = "Planning progress",
}: {
  completed: number;
  total: number;
  label?: string;
}) {
  const percent = total ? Math.round((completed / total) * 100) : 0;
  return (
    <div className="preparation-progress">
      <div className="preparation-progress-label">
        <strong>
          {completed} of {total} steps handled
        </strong>
        <span>{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={completed}
        aria-valuemin={0}
        aria-valuemax={total || 1}
        className="preparation-progress-track"
      >
        <div className="checklist-progress" style={{ width: `${percent}%` }} />
      </div>
      <p>Planning progress, not a safety score.</p>
    </div>
  );
}
/** Decorative brand illustration, never equipment or a measured room. */
export function PreparationIllustration() {
  return (
    <Image
      className="preparation-illustration"
      src="/images/preparation-clay.webp"
      width={384}
      height={278}
      sizes="128px"
      alt=""
      aria-hidden="true"
    />
  );
}
export function PlanEquipmentCard({
  plan,
  id,
  href,
}: {
  plan: Plan;
  id: string;
  href?: string;
}) {
  const e = readiness(plan, id),
    item = e.equipment;
  if (!item) return null;
  return (
    <Link
      className="preparation-equipment-card"
      href={href ?? preparationPath("equipment", id)}
    >
      <EquipmentThumbnail
        id={id}
        image={item.referenceImage}
        name={item.name}
        className="h-20 w-20"
      />
      <div>
        <h3>{item.name}</h3>
        <span
          className={`preparation-badge ${e.status === "Checked" ? "badge-checked" : ""}`}
        >
          {e.status}
        </span>
        {plan.preferred === id && (
          <span className="preparation-badge badge-checked">
            Preferred option
          </span>
        )}
      </div>
      <ChevronRight size={20} aria-hidden />
    </Link>
  );
}
export function PlanStatusSummary({ plan, id }: { plan: Plan; id: string }) {
  const e = readiness(plan, id),
    s = e.space;
  const extent = s
    ? [
        s.unusedWidth < 0
          ? `${displayCm(-s.unusedWidth)} cm width shortfall`
          : "",
        s.unusedDepth < 0
          ? `${displayCm(-s.unusedDepth)} cm depth shortfall`
          : "",
      ]
        .filter(Boolean)
        .join(" · ")
    : "";
  const rows = [
    [
      "Footprint",
      !s
        ? "Measurements needed"
        : s.footprintFits
          ? "Footprint fits"
          : "Footprint does not fit",
      Boolean(s?.footprintFits),
    ],
    [
      "Extra space around equipment",
      plan.optional[id]?.allowances === "na"
        ? "Not applicable by user"
        : !s
          ? "Not assessed"
          : !s.advanced
            ? "Equipment only"
            : !s.reviewed
              ? "Review required"
              : s.allowanceFits
                ? "Fits selected extra space"
                : extent,
      Boolean(s?.allowanceFits),
    ],
    [
      "Doorway",
      plan.optional[id]?.doorway === "na"
        ? "Not applicable by user"
        : e.door.remaining === null
          ? "Not checked"
          : e.door.remaining < 0
            ? `${displayCm(-e.door.remaining)} cm shortfall`
            : e.door.remaining === 0
              ? "No spare width"
              : `${displayCm(e.door.remaining)} cm remaining`,
      e.door.remaining !== null && e.door.remaining > 0,
    ],
  ];
  return (
    <ul className="preparation-status-list">
      {rows.map(([label, text, ok]) => {
        const unknown =
          label === "Footprint"
            ? !s
            : label === "Extra space around equipment"
              ? plan.optional[id]?.allowances === "na" ||
                !s?.advanced ||
                !s.reviewed
              : plan.optional[id]?.doorway === "na" ||
                e.door.remaining === null;
        const Icon = unknown ? CircleHelp : ok ? CheckCircle2 : AlertTriangle;
        return (
          <li
            key={String(label)}
            data-state={unknown ? "unknown" : ok ? "fit" : "short"}
          >
            <Icon size={19} aria-hidden />
            <span>
              <span className="text-caption text-muted">{label}</span>
              <strong>{text}</strong>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
export function PreparationIssueRow({
  plan,
  issue,
  thumbnail = false,
}: {
  plan: Plan;
  issue: PlanningIssue;
  thumbnail?: boolean;
}) {
  const entry = planningFacts(plan, { id: issue.equipmentId }).entries[0];
  if (!entry) return null;
  const key = issue.id.split(":").at(-1),
    s = entry.space;
  const Icon = key?.startsWith("door")
    ? DoorOpen
    : issue.kind === "preparation"
      ? ClipboardCheck
      : Ruler;
  const desc =
    key === "allowanceFit" && s
      ? [
          s.unusedWidth < 0
            ? `${displayCm(-s.unusedWidth)} cm more width needed`
            : "",
          s.unusedDepth < 0
            ? `${displayCm(-s.unusedDepth)} cm more depth needed`
            : "",
        ]
          .filter(Boolean)
          .join(" · ")
      : key === "doorway" &&
          entry.doorway.remaining !== null &&
          entry.doorway.remaining < 0
        ? `${displayCm(-entry.doorway.remaining)} cm doorway shortfall`
        : issue.text.slice(entry.name.length + 2);
  return (
    <Link className="preparation-issue-row" href={preparationIssueHref(issue)}>
      {thumbnail ? (
        <EquipmentThumbnail
          id={issue.equipmentId}
          image={readiness(plan, issue.equipmentId).equipment?.referenceImage}
          name={entry.name}
          className="h-20 w-20"
        />
      ) : (
        <span className="preparation-issue-icon">
          <Icon size={23} aria-hidden />
        </span>
      )}
      <span>
        <strong>{issue.action.label}</strong>
        <span>{desc}</span>
      </span>
      <ChevronRight size={20} aria-hidden />
    </Link>
  );
}
