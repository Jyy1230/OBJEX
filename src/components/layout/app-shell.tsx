import { Logo } from "@/components/brand/logo";
import { NavigationContext } from "./navigation-context";
import Link from "next/link";
import { Navigation } from "./navigation";
import { TextSizeControl } from "./text-size-control";
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <NavigationContext>
      <a
        href="#main"
        className="skip-link fixed left-5 top-5 z-50 -translate-y-24 rounded-control bg-accent px-5 py-3 text-background focus:translate-y-0"
      >
        Skip to content
      </a>
      <div className="app-header-bar">
      <header className="app-header mx-auto flex w-full max-w-6xl items-center justify-between gap-5 px-5 py-3 md:px-8">
        <Link
          href="/"
          aria-label="RUANG home"
          className="brand-home inline-flex min-h-12 shrink-0 items-center"
        >
          <Logo decorative />
        </Link>
        <TextSizeControl />
        <Navigation />
      </header>
      </div>
      <main
        id="main"
        className="app-main mx-auto w-full max-w-6xl px-5 py-4 md:px-8 md:py-8"
      >
        {children}
      </main>
      <footer className="app-footer mx-auto mb-[calc(5rem+env(safe-area-inset-bottom))] flex w-full max-w-6xl flex-wrap justify-between gap-4 border-t border-border px-5 py-6 text-small text-muted md:mb-0 md:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <Logo className="brand-logo-footer" />
          <p>Make room for care.</p>
        </div>
      </footer>
    </NavigationContext>
  );
}
