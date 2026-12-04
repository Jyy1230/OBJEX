"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Compass, Box, Ruler, ClipboardCheck } from "lucide-react";
import { usePlan } from "@/features/spatial/use-plan";
import { resolveEquipment, validId } from "@/features/spatial/store";
import { contextPath, assetForEquipment } from "@/features/planning/assets";
export function Journey() {
  const path = usePathname(),
    q = useSearchParams(),
    { plan } = usePlan();
  if (
    ![
      "/equipment",
      "/import",
      "/preview",
      "/space-fit",
      "/doorway",
      "/compare",
      "/my-plan",
      "/report",
    ].includes(path) &&
    !path.startsWith("/equipment/")
  )
    return null;
  const supplied = q.get("equipment"),
    detail = path.startsWith("/equipment/") ? path.split("/")[2] : undefined;
  const id =
    [supplied, detail, ...plan.selected].find(
      (v) => v && validId(v) && resolveEquipment(plan, v),
    ) ?? undefined;
  const active = ["/import", "/preview"].includes(path)
    ? 1
    : ["/space-fit", "/doorway", "/compare"].includes(path)
      ? 2
      : ["/my-plan", "/report"].includes(path)
        ? 3
        : 0;
  const stages = [
    { name: "Discover", href: "/equipment", Icon: Compass },
    {
      name: "Visualise",
      href: contextPath(
        id && assetForEquipment(id)?.model ? "/preview" : "/import",
        id,
      ),
      Icon: Box,
    },
    { name: "Check", href: contextPath("/space-fit", id), Icon: Ruler },
    {
      name: "Prepare",
      href: contextPath("/my-plan", id),
      Icon: ClipboardCheck,
    },
  ];
  return (
    <nav
      aria-label="Optional planning journey"
      className={`journey mb-6 ${["/space-fit", "/doorway", "/compare"].includes(path) ? "journey-compact" : ""}`}
    >
      <ol>
        {stages.map(({ name, href, Icon }, i) => (
          <li key={name}>
            <Link href={href} aria-current={i === active ? "step" : undefined}>
              <Icon size={18} aria-hidden />
              <span>{name}</span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
