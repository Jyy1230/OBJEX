"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Box, House, Plus, Ruler, Columns2 } from "lucide-react";
import { navigation } from "@/config/navigation";

const icons = { home: House, create: Plus, preview: Box, fit: Ruler, compare: Columns2 };

export function Navigation() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main navigation" className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background px-2 pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:p-0">
      <ul className="mx-auto flex max-w-lg justify-between gap-1 md:max-w-none md:gap-2">
        {navigation.map(({ href, label, icon }) => {
          const Icon = icons[icon];
          const active = pathname === href;
          return <li key={href} className="flex-1 md:flex-none"><Link href={href} aria-current={active ? "page" : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-control px-1 text-[11px] font-medium md:min-h-12 md:flex-row md:gap-2 md:px-3 md:text-small ${active ? "text-accent" : "text-muted hover:text-foreground"}`}><Icon size={20} aria-hidden="true" />{label}</Link></li>;
        })}
      </ul>
    </nav>
  );
}
