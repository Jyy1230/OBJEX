import type { ButtonHTMLAttributes } from "react";

export const primaryActionClass =
  "action-button inline-flex min-h-12 items-center justify-center gap-2 rounded-control bg-accent px-6 py-3 text-small font-semibold text-white transition-opacity hover:opacity-90";

export function Button({
  className = "",
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary";
}) {
  return (
    <button
      className={`${variant === "secondary" ? "secondary" : primaryActionClass} disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    />
  );
}
