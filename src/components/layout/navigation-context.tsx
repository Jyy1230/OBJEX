"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  navigationSection,
  type MainSection,
} from "@/config/navigation-context";

const SectionContext = createContext<MainSection>("/equipment");
export const useNavigationSection = () => useContext(SectionContext);

export function NavigationContext({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [route, setRoute] = useState(() => ({
    pathname,
    section: navigationSection(pathname),
  }));
  const section = navigationSection(pathname, route.section);
  if (route.pathname !== pathname) setRoute({ pathname, section });
  return (
    <SectionContext.Provider value={section}>
      {children}
    </SectionContext.Provider>
  );
}
