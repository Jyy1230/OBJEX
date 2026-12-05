"use client";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { SheetDialog } from "./sheet-dialog";

type ConfirmOptions = {
  title: string;
  message?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
};

/**
 * In-site replacement for window.confirm(). The browser's own box looks like a
 * system/desktop notification, ignores the app's text size and styling, and
 * varies by browser. This keeps every confirmation consistent with "Reset plan"
 * (Nielsen #4 Consistency, #5 Error prevention).
 *
 * Usage: const [confirm, confirmDialog] = useConfirm();
 *        if (await confirm({...})) doIt();   and render {confirmDialog}.
 */
export function useConfirm() {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);
  const confirm = useCallback(
    (next: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        resolver.current = resolve;
        setOptions(next);
      }),
    [],
  );
  const settle = (ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setOptions(null);
  };
  const danger = options?.tone !== "default";
  const dialog = (
    <SheetDialog
      open={!!options}
      onClose={() => settle(false)}
      tone={danger ? "danger" : "default"}
      title={options?.title ?? ""}
      description={
        options?.message &&
        (danger ? (
          <p className="reset-warning">
            <TriangleAlert size={20} aria-hidden />
            <span>{options.message}</span>
          </p>
        ) : (
          <p>{options.message}</p>
        ))
      }
      footer={
        <>
          <button
            type="button"
            className="secondary"
            onClick={() => settle(false)}
          >
            {options?.cancelLabel ?? "Cancel"}
          </button>
          <button
            type="button"
            className={danger ? "danger-action" : "action-button"}
            onClick={() => settle(true)}
          >
            {options?.confirmLabel}
          </button>
        </>
      }
    />
  );
  return [confirm, dialog] as const;
}
