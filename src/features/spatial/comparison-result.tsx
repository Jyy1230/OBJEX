import { CheckCircle2, AlertTriangle, CircleHelp } from "lucide-react";
import { compareSpatial } from "./engine";
import { displayCm } from "./workflow";
export type ComparisonRow = ReturnType<typeof compareSpatial>["rows"][number];
export function ResultLine({
  label,
  state,
  text,
}: {
  label: string;
  state: "fit" | "short" | "unknown";
  text: string;
}) {
  const Icon =
    state === "fit"
      ? CheckCircle2
      : state === "short"
        ? AlertTriangle
        : CircleHelp;
  return (
    <div className={`comparison-status status-${state}`}>
      <Icon size={19} aria-hidden />
      <div>
        <span>{label}</span>
        <strong>{text}</strong>
      </div>
    </div>
  );
}
export function ComparisonStatuses({
  row,
  na,
}: {
  row: ComparisonRow;
  na: boolean;
}) {
  const s = row.space;
  const short = s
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
  return (
    <div className="comparison-statuses">
      <ResultLine
        label="Footprint"
        state={!s ? "unknown" : s.footprintFits ? "fit" : "short"}
        text={
          !s
            ? "Measurements needed"
            : s.footprintFits
              ? "Footprint fits"
              : "Footprint does not fit"
        }
      />
      <ResultLine
        label="Extra space around equipment"
        state={
          !s || !s.advanced || !s.reviewed
            ? "unknown"
            : s.allowanceFits
              ? "fit"
              : "short"
        }
        text={
          !s
            ? "Measurements needed"
            : !s.advanced
              ? "Not requested"
              : !s.reviewed
                ? "Review extra space"
                : s.allowanceFits
                  ? "Fits selected extra space"
                  : short
        }
      />
      <ResultLine
        label="Doorway width"
        state={
          na || row.doorway.remaining === null
            ? "unknown"
            : row.doorway.remaining < 0
              ? "short"
              : "fit"
        }
        text={
          na
            ? "Not applicable by user"
            : row.doorway.remaining === null
              ? "Not assessed"
              : row.doorway.remaining < 0
                ? `${displayCm(-row.doorway.remaining)} cm shortfall`
                : row.doorway.remaining === 0
                  ? "No spare width"
                  : `${displayCm(row.doorway.remaining)} cm remaining`
        }
      />
    </div>
  );
}
