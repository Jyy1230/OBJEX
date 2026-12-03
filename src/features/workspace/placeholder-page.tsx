import Link from "next/link";
import { ArrowLeft, CircleDashed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyStage } from "@/components/ui/empty-stage";
import { workspacePages, type WorkspacePageKey } from "./definitions";

export function PlaceholderPage({ page }: { page: WorkspacePageKey }) {
  const content = workspacePages[page];
  return <>
    <Link href="/" className="mb-8 inline-flex min-h-12 items-center gap-2 text-small text-muted hover:text-foreground"><ArrowLeft size={18} aria-hidden="true" />Back to home</Link>
    <div className="grid items-start gap-8 md:grid-cols-2 md:gap-12">
      <section>
        <p className="mb-4 text-caption font-semibold uppercase tracking-widest text-accent">{content.step}</p>
        <h1 className="mb-4 text-h1 font-bold tracking-tight sm:text-display">{content.title}</h1>
        <p className="max-w-lg leading-relaxed text-muted">{content.description}</p>
        <div className="my-8 rounded-card border border-border bg-surface p-6">
          <h2 className="mb-4 text-h3 font-semibold">Planned for a later phase</h2>
          <ul className="space-y-4">{content.planned.map(item => <li key={item} className="flex items-center gap-3 text-small text-muted"><CircleDashed size={18} className="shrink-0 text-accent" aria-hidden="true" />{item}</li>)}</ul>
        </div>
        <Button disabled aria-describedby="phase-note">{content.action}</Button>
        <p id="phase-note" className="mt-4 max-w-lg text-small leading-relaxed text-muted">Phase 1 placeholder. {content.note}</p>
      </section>
      <EmptyStage />
    </div>
  </>;
}
