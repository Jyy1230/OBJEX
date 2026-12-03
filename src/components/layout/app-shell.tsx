import Link from "next/link";
import { Navigation } from "./navigation";
export function AppShell({ children }: { children: React.ReactNode }) {
  return <>
    <a href="#main" className="fixed left-5 top-5 z-50 -translate-y-24 rounded-control bg-accent px-5 py-3 text-background focus:translate-y-0">Skip to content</a>
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-5 border-b border-border px-5 py-5 md:px-8">
      <Link href="/" aria-label="RUANG home" className="font-heading text-[30px] font-semibold tracking-tight text-accent">ruang<span className="text-foreground">.</span></Link>
      <span className="text-small text-muted md:hidden">Make room for care.</span><Navigation />
    </header>
    <main id="main" className="mx-auto w-full max-w-6xl px-5 py-8 md:px-8 md:py-12">{children}</main>
    <footer className="mx-auto mb-[calc(5rem+env(safe-area-inset-bottom))] flex w-full max-w-6xl flex-wrap justify-between gap-4 border-t border-border px-5 py-6 text-small text-muted md:mb-0 md:px-8"><p>ruang. · Make room for care.</p><p>Made for Malaysian families. A planning aid, not clinical advice.</p></footer>
  </>;
}
