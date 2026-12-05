"use client";

import Link from "next/link";
import { useNavigationSection } from "./navigation-context";
import { House, LayoutGrid, ClipboardList, ScanLine } from "lucide-react";
import { navigation } from "@/config/navigation";

const icons = {
  home: House,
  equipment: LayoutGrid,
  plan: ClipboardList,
  ar: ScanLine,
};

export function Navigation() {
  const section = useNavigationSection();
  return (
    <nav
      aria-label="Main navigation"
      className="app-navigation fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background px-2 pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:p-0"
    >
      <ul className="mx-auto flex max-w-lg justify-between gap-1 md:max-w-none md:gap-2">
        {navigation.map(({ href, label, icon }) => {
          const Icon = icons[icon];
          const active = section === href;
          return (
            <li key={href} className="flex-1 md:flex-none">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`nav-link flex min-h-16 flex-col items-center justify-center gap-1 relative rounded-control px-1 text-caption font-medium md:min-h-12 md:flex-row md:gap-2 md:px-3 md:text-small ${active ? "text-accent font-semibold" : "text-muted hover:text-foreground"}`}
              >
                <Icon
                  size={21}
                  aria-hidden="true"
                  fill={
                    active && icon === "equipment" ? "currentColor" : "none"
                  }
                />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
