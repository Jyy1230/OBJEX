import type { Metadata, Viewport } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";

export const metadata: Metadata = {
  title: { default: "RUANG — Make room for care.", template: "%s | RUANG" },
  description: "An AR home care readiness planner for Malaysian families and caregivers. Explore equipment, visualise your room and prepare a practical care plan.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#205D60" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className="antialiased"><body><AppShell>{children}</AppShell></body></html>;
}
