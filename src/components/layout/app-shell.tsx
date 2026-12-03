import Link from "next/link";
import { Box } from "lucide-react";
import { Navigation } from "./navigation";

export function AppShell({ children }: { children: React.ReactNode }) {
  return <>
    <a href="#main" className="fixed left-5 top-5 z-50 -translate-y-24 rounded-control bg-accent px-5 py-3 text-background focus:translate-y-0">Skip to content</a>
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-5 border-b border-border px-5 py-5 md:px-8">
      <Link href="/" aria-label="OBJEX home" className="flex items-center gap-2 font-heading text-h2 font-bold tracking-tight"><Box aria-hidden="true" className="text-accent" size={28} />OBJEX<span className="text-accent">.</span></Link>
      <span className="rounded-full border border-border px-3 py-1 text-caption text-muted md:hidden">Phase 2</span>
      <Navigation />
    </header>
    <main id="main" className="mx-auto w-full max-w-6xl px-5 py-8 pb-8 md:px-8 md:py-12">{children}</main>
    <footer className="mx-auto mb-[calc(5rem+env(safe-area-inset-bottom))] flex w-full max-w-6xl flex-wrap justify-between gap-3 border-t border-border px-5 py-6 text-caption text-muted md:mb-0 md:px-8"><p>IMAGINE. GENERATE. EXPERIENCE.</p><p>Phase 2 · Viewer & AR proof of concept</p></footer>
  </>;
}
