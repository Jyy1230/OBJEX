import type { ReactNode } from "react";
export function SectionHeading({
  step,
  title,
  description,
  action,
}: {
  step?: number;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div className="flex min-w-0 items-start gap-3">
        {step && (
          <span className="section-step" aria-hidden="true">
            {String(step).padStart(2, "0")}
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-h3 font-semibold">{title}</h2>
          {description && (
            <p className="mt-1 text-small text-muted">{description}</p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}
