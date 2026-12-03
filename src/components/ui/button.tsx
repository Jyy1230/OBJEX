import type { ButtonHTMLAttributes } from "react";

export const primaryActionClass = "inline-flex min-h-12 items-center justify-center gap-2 rounded-control bg-accent px-6 py-3 text-small font-semibold text-background transition-opacity hover:opacity-90";

export function Button({ className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={`${primaryActionClass} disabled:cursor-not-allowed disabled:opacity-50 ${className}`} {...props} />;
}
