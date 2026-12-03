import { Box } from "lucide-react";

export function EmptyStage() {
  return <div className="relative flex min-h-64 flex-col items-center justify-center gap-5 overflow-hidden rounded-card border border-border bg-surface p-8 sm:min-h-80">
    <div aria-hidden="true" className="stage-grid absolute inset-0 opacity-20" />
    <Box size={88} strokeWidth={0.8} className="relative text-accent" aria-hidden="true" />
    <p className="relative text-center text-small text-muted">Your object starts here.</p>
    <span className="relative rounded-full border border-border bg-background px-3 py-1 text-caption text-muted">Illustration · No model loaded</span>
  </div>;
}
