"use client";
import { savedPlanPath } from "./session";
import { useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CheckCircle2, AlertTriangle, CircleX } from "lucide-react";
import type { Plan, SpatialMeasurements } from "./types";
import { validId, resolveEquipment, selectableEquipment } from "./store";
import { contextPath } from "../planning/assets";
export function useEquipmentId(_plan: Plan, initial?: string) {
  const q = useSearchParams().get("equipment") ?? initial ?? "";
  const [choice, setChoice] = useState<{ route: string; id: string }>();
  const id = choice?.route === q ? choice.id : validId(q) ? q : "";
  return [id, (id: string) => setChoice({ route: q, id })] as const;
}
export function number(value: string) {
  return value.trim() === "" ? undefined : Number(value);
}
export function Field({
  label,
  value,
  onChange,
  type = "number",
  required = false,
  maxLength = 300,
  unit,
  displayLabel,
  disabled = false,
  description,
  invalid = false,
  errorId,
}: {
  label: string;
  value?: string | number;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  maxLength?: number;
  unit?: string;
  displayLabel?: string;
  disabled?: boolean;
  description?: string;
  /** Marks the field as needing attention (WCAG 3.3.1) and links it to the message. */
  invalid?: boolean;
  errorId?: string;
}) {
  return (
    <label className="block min-w-0 text-small font-medium">
      {description ? (
        <span className="measurement-field-label">
          <strong>{displayLabel ?? label}</strong>
          <span>{description}</span>
        </span>
      ) : (
        (displayLabel ?? label)
      )}
      <span className={unit ? "unit-input" : "field-control"}>
        <input
          aria-label={label}
          className="field"
          type={type}
          inputMode={type === "number" ? "decimal" : undefined}
          step={type === "number" ? "any" : undefined}
          enterKeyHint={type === "number" ? "next" : undefined}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          aria-required={required || undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid && errorId ? errorId : undefined}
          disabled={disabled}
          maxLength={maxLength}
        />
        {unit && (
          <span className="input-unit" aria-hidden="true">
            {unit}
          </span>
        )}
      </span>
    </label>
  );
}
/** Persistent, inline error beside the fields it refers to (Nielsen #9, WCAG 3.3.1/3.3.3). */
export function FormError({
  message,
  id = "space-form-error",
}: {
  message?: string;
  id?: string;
}) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="form-error">
      <CircleX size={20} aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}
export function EquipmentSelect({
  plan,
  id,
  onChange,
}: {
  plan: Plan;
  id: string;
  onChange: (id: string) => void;
}) {
  return (
    <label className="block text-small">
      Selected equipment
      <select
        aria-label="Selected equipment"
        className="field"
        value={id}
        onChange={(e) => onChange(e.target.value)}
      >
        {[
          ...new Set([
            ...selectableEquipment(plan).map((item) => item.id),
            ...(resolveEquipment(plan, id) ? [id] : []),
          ]),
          ...(id === "custom" ? ["custom"] : []),
        ].map((id) => (
          <option key={id} value={id}>
            {resolveEquipment(plan, id)?.name}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Status({
  text,
  tone = "review",
}: {
  text: string;
  tone?: "success" | "review" | "error";
}) {
  const Icon =
    tone === "success"
      ? CheckCircle2
      : tone === "error"
        ? CircleX
        : AlertTriangle;
  return (
    <p
      className={`inline-flex items-center gap-2 text-small font-semibold ${tone === "success" ? "text-success" : tone === "error" ? "text-error" : "text-warning"}`}
    >
      <Icon size={18} aria-hidden="true" />
      {text}
    </p>
  );
}
export function PlanningLinks({
  id,
  omitPaths = [],
  resumeSaved = false,
}: {
  id: string;
  omitPaths?: string[];
  resumeSaved?: boolean;
}) {
  const pathname = usePathname();
  return (
    <div className="planning-links mt-4 text-small text-accent">
      {[
        ["/space-fit", "Check your space"],

        ["/import", "Import matching model"],
        ["/compare", "Compare options"],
      ]
        .filter(([path]) => path !== pathname && !omitPaths.includes(path))
        .map(([path, label]) => (
          <Link
            className="inline-flex min-h-11 items-center gap-1"
            key={path}
            href={
              resumeSaved && path !== "/import"
                ? savedPlanPath(contextPath(path, id))
                : contextPath(path, id)
            }
          >
            {label}
            <ArrowRight size={15} />
          </Link>
        ))}
    </div>
  );
}
export function PhysicalFields({
  m,
  set,
  compact = false,
}: {
  compact?: boolean;
  m: SpatialMeasurements;
  set: (next: SpatialMeasurements) => void;
}) {
  return (
    <>
      <div className="dimension-fields grid grid-cols-2 gap-3">
        <Field
          label="Equipment width (cm)"
          value={m.width}
          onChange={(v) =>
            set({
              ...m,
              width: number(v),
              confirmed: false,
              measurementOrigin: "user",
            })
          }
          required
        />
        <Field
          label="Equipment length (cm)"
          value={m.depth}
          onChange={(v) =>
            set({
              ...m,
              depth: number(v),
              confirmed: false,
              measurementOrigin: "user",
            })
          }
          required
        />
      </div>
      {compact ? (
        <details className="size-source-details">
          <summary className="min-h-11 cursor-pointer text-small font-medium">
            Optional height & measurement source
          </summary>
          <Field
            label="Optional equipment height (cm)"
            value={m.height}
            onChange={(v) => set({ ...m, height: number(v) })}
          />
          <Field
            label="Measurement source"
            type="text"
            value={m.source}
            onChange={(v) => set({ ...m, source: v })}
          />
        </details>
      ) : (
        <>
          <Field
            label="Optional equipment height (cm)"
            value={m.height}
            onChange={(v) => set({ ...m, height: number(v) })}
          />
          <Field
            label="Measurement source"
            type="text"
            value={m.source}
            onChange={(v) => set({ ...m, source: v })}
          />
        </>
      )}
      <p className="text-caption text-muted">
        Based on the measurements shown. Model geometry and AR do not establish
        physical size.
      </p>
    </>
  );
}
