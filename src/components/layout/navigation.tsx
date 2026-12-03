"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, Armchair, ClipboardList } from "lucide-react";
import { navigation } from "@/config/navigation";

const icons = { home: House, equipment: Armchair, plan: ClipboardList };

export function Navigation() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main navigation" className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 px-2 backdrop-blur-sm pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:p-0">
      <ul className="mx-auto flex max-w-lg justify-between gap-1 md:max-w-none md:gap-2">
        {navigation.map(({ href, label, icon }) => {
          const Icon = icons[icon];
          const active = pathname === href || (href === "/equipment" && pathname.startsWith("/equipment/")) || (href === "/equipment" && ["/import", "/create", "/preview"].some(path => pathname.startsWith(path))) || (href === "/my-plan" && ["/space-fit", "/compare"].includes(pathname));
          return <li key={href} className="flex-1 md:flex-none"><Link href={href} aria-current={active ? "page" : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 relative rounded-control px-1 text-caption font-medium md:min-h-12 md:flex-row md:gap-2 md:px-3 md:text-small ${active ? "text-accent after:absolute after:top-0 after:h-1 after:w-8 after:rounded-full after:bg-accent md:after:hidden" : "text-muted hover:text-foreground"}`}><Icon size={20} aria-hidden="true" />{label}</Link></li>;
        })}
      </ul>
    </nav>
  );
}
