import type { Metadata, Viewport } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/space-grotesk/600.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/ibm-plex-mono/400.css";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";

export const metadata: Metadata = {
  title: { default: "OBJEX — Imagine. Generate. Experience.", template: "%s | OBJEX" },
  description: "A foundation for AI-powered 3D creation and AR visualisation. Imagine an object, explore it in 3D and experience it in your space.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#17181C" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className="antialiased"><body><AppShell>{children}</AppShell></body></html>;
}
