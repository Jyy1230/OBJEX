"use client";
import Link from "next/link";
import Image from "next/image";
import {
  Trash2,
  Pencil,
  Bookmark,
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowLeftRight,
  FileText,
} from "lucide-react";
import { SupplierAction } from "../planning/supplier-action";
import { removeSavedEquipment } from "./report-scope";
import { useSearchParams } from "next/navigation";
import { usePlan } from "./use-plan";
import { resolveEquipment } from "./store";
import { checkedFootprint, validDimension } from "./footprint";
import { savedEquipmentStatus } from "./saved-equipment";
import { EquipmentThumbnail } from "../planning/equipment-thumbnail";
import { primaryActionClass } from "@/components/ui/button";
import { AISummary } from "../ai/summary";
import { ResetPlanAction } from "./reset-plan";
import { spacePath } from "./workflow";
import { contextPath } from "../planning/assets";
import { savedPlanPath } from "./session";
import { useConfirm } from "@/components/ui/confirm-dialog";
const dimensions = (width: unknown, length: unknown) =>
  validDimension(width) && validDimension(length)
    ? `${width} × ${length} cm`
    : "Not entered";
export function Dashboard() {
  const { plan, ready, update, warning } = usePlan(),
    q = useSearchParams();
  const [confirm, confirmDialog] = useConfirm();
  if (!ready) return <p role="status">Loading My Plan…</p>;
  const ids = plan.selected.filter((id) => resolveEquipment(plan, id)),
    statuses = ids.map((id) => savedEquipmentStatus(plan.measurements[id]));
  const focused =
    q.get("equipment") && ids.includes(q.get("equipment")!)
      ? q.get("equipment")
      : null;
  if (q.get("view") === "summary")
    return (
      <AISummary
        plan={plan}
        equipmentId={q.get("equipment") ?? undefined}
        journey
      />
    );
  const stats = [
    { label: "Saved items", value: ids.length, Icon: Bookmark, kind: "saved" },
    {
      label: "Fit",
      value: statuses.filter((s) => s === "Fits").length,
      Icon: CheckCircle2,
      kind: "fit",
    },
    {
      label: "Do not fit",
      value: statuses.filter((s) => s === "Does not fit").length,
      Icon: XCircle,
      kind: "nonfit",
    },
    {
      label: "Not checked",
      value: statuses.filter((s) => s === "Not checked").length,
      Icon: Clock,
      kind: "unchecked",
    },
  ];
  return (
    <div className="preparation-workflow simple-plan calm-plan">
      {confirmDialog}
      <h1 className="text-h1 font-semibold">Your home care plan</h1>
      <section className="plan-overview" aria-labelledby="plan-overview-title">
        <div className="plan-overview-heading">
          <h2 id="plan-overview-title">Plan overview</h2>
          <Image
            src="/images/preparation-clay.webp"
            width={112}
            height={81}
            sizes="112px"
            className="plan-overview-art"
            alt=""
            aria-hidden
          />
        </div>
        <dl className="plan-overview-stats">
          {stats.map(({ label, value, Icon, kind }) => (
            <div key={kind} className={`overview-stat stat-${kind}`}>
              <dt>
                <Icon size={26} strokeWidth={1.8} aria-hidden />
                <span>{label}</span>
              </dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section
        className="plan-equipment-section"
        aria-labelledby="your-equipment-heading"
      >
        <div className="plan-equipment-heading">
          <h2 id="your-equipment-heading">Your equipment</h2>
          <Link
            className="plan-add"
            href="/equipment"
            title="Add equipment"
            aria-label="Add equipment"
          >
            <Plus size={19} strokeWidth={1.8} aria-hidden />
            Add
          </Link>
        </div>
        {!ids.length && (
          <p className="plan-empty-state">No equipment saved yet.</p>
        )}
        <div className="calm-plan-items">
          {(focused && q.get("view") === "equipment" ? [focused] : ids).map(
            (id) => {
              const item = resolveEquipment(plan, id)!,
                m = plan.measurements[id],
                r = checkedFootprint(m),
                status = savedEquipmentStatus(m);
              const step = r
                ? "results"
                : validDimension(m?.width) && validDimension(m?.depth)
                  ? "room"
                  : "equipment";
              const action = r ? "View result" : "Check if it fits";
              return (
                <article
                  className="calm-equipment-card"
                  key={id}
                  aria-labelledby={`plan-item-${id}`}
                >
                  <div className="calm-equipment-heading">
                    <EquipmentThumbnail
                      id={id}
                      image={item.referenceImage}
                      name={item.name}
                      className="plan-equipment-thumb"
                      sizes="96px"
                    />
                    <div className="plan-equipment-name">
                      <h3 id={`plan-item-${id}`}>{item.name}</h3>
                      <span
                        className={`fit-badge ${status === "Fits" ? "fit-yes" : status === "Does not fit" ? "fit-no" : "fit-missing"}`}
                      >
                        {status}
                      </span>
                    </div>
                    <div
                      className="plan-management-actions"
                      role="group"
                      aria-label={`Manage ${item.name}`}
                    >
                      <SupplierAction id={id} name={item.name} iconOnly />
                      <Link
                        href={savedPlanPath(spacePath(id))}
                        className="plan-icon-action"
                        aria-label={`Edit measurements: ${item.name}`}
                        title="Edit measurements"
                      >
                        <Pencil size={21} strokeWidth={1.8} aria-hidden />
                      </Link>
                      <button
                        className="plan-icon-action plan-trash-action"
                        aria-label={`Remove equipment: ${item.name}`}
                        title="Remove equipment"
                        aria-haspopup="dialog"
                        onClick={async () => {
                          if (
                            await confirm({
                              title: `Remove ${item.name}?`,
                              message:
                                "It will be taken off My Plan. Your other equipment stays as it is.",
                              confirmLabel: "Remove",
                            })
                          )
                            update(removeSavedEquipment(plan, id));
                        }}
                      >
                        <Trash2 size={21} strokeWidth={1.8} aria-hidden />
                      </button>
                    </div>
                  </div>
                  <dl className="plan-dimension-columns">
                    <div>
                      <dt>Equipment</dt>
                      <dd>{dimensions(m?.width, m?.depth)}</dd>
                    </div>
                    <div>
                      <dt>Room</dt>
                      <dd>
                        {validDimension(m?.roomWidth) &&
                        validDimension(m?.roomDepth)
                          ? dimensions(m?.roomWidth, m?.roomDepth)
                          : "Not measured"}
                      </dd>
                    </div>
                  </dl>
                  <Link
                    className={primaryActionClass + " plan-item-primary"}
                    href={savedPlanPath(spacePath(id, step))}
                  >
                    {action}
                  </Link>
                  <div className="plan-item-secondary">
                    <Link href={contextPath("/compare", id)}>
                      <ArrowLeftRight size={20} strokeWidth={1.8} aria-hidden />
                      Compare
                    </Link>
                    <Link href={`/report?equipment=${encodeURIComponent(id)}`}>
                      <FileText size={20} strokeWidth={1.8} aria-hidden />
                      Report
                    </Link>
                  </div>
                </article>
              );
            },
          )}
        </div>
      </section>
      {warning && <p role="alert">{warning}</p>}
      <ResetPlanAction />
    </div>
  );
}
export { Dashboard as MyPlan };
