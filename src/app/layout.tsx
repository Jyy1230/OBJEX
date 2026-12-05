import type { Metadata, Viewport } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "./globals.css";
import { ActivePlanningSession } from "@/features/spatial/active-session";
import { AppShell } from "@/components/layout/app-shell";
import { textSizeBootstrap } from "@/components/layout/text-size-control";

export const metadata: Metadata = {
  metadataBase: new URL("https://ruang-homecare.vercel.app"),
  applicationName: "RUANG",
  icons: { icon: [{url:"/favicon.svg",type:"image/svg+xml"}], apple:"/apple-icon.png" },
  openGraph: { title:"RUANG — Make room for care.", description:"Make room for care. Plan your home care space with RUANG.", images:[{url:"/brand/social.png",width:1200,height:630,alt:"ruang. — Make room for care."}] },
  twitter: { card:"summary_large_image",title:"RUANG — Make room for care.", images:["/brand/social.png"] },
  title: { default: "RUANG — Make room for care.", template: "%s | RUANG" },
  description: "An AR home care readiness planner for Malaysian families and caregivers. Explore equipment, visualise your room and prepare a practical care plan.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#205D60" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className="antialiased" suppressHydrationWarning><body><script dangerouslySetInnerHTML={{ __html: textSizeBootstrap }} /><ActivePlanningSession><AppShell>{children}</AppShell></ActivePlanningSession></body></html>;
}
