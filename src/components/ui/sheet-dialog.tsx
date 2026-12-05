"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

/**
 * Accessible popup built on the native <dialog> element:
 * - showModal() traps focus, makes the page behind inert and closes on Escape;
 * - focus returns to the opening button when it closes (WCAG 2.4.3);
 * - a bottom sheet on phones (thumb reach) and a centred card on larger screens.
 */
export function SheetDialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  tone = "default",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  tone?: "default" | "danger";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={`sheet-dialog ${tone === "danger" ? "sheet-danger" : ""}`}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        // A tap on the dimmed backdrop (the dialog box itself, outside its content) closes it.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-dialog-body">
        <div className="sheet-dialog-header">
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className="sheet-dialog-close"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={22} aria-hidden />
          </button>
        </div>
        {description && <div className="sheet-dialog-description">{description}</div>}
        {children}
        {footer && <div className="sheet-dialog-footer">{footer}</div>}
      </div>
    </dialog>
  );
}
