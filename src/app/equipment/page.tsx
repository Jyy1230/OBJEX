import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Catalogue } from "@/features/planning/workspace";
import { contextPath } from "@/features/planning/assets";
export const metadata: Metadata = { title: "Equipment" };
async function EquipmentContent({
  searchParams,
}: {
  searchParams: Promise<{ tool?: string; equipment?: string }>;
}) {
  const query = await searchParams;
  if (query.tool === "visualise")
    redirect(contextPath("/import", query.equipment));
  if (query.tool === "check")
    redirect(contextPath("/space-fit", query.equipment));
  return <Catalogue />;
}
export default function Page(props: {
  searchParams: Promise<{ tool?: string; equipment?: string }>;
}) {
  return (
    <Suspense fallback={<p role="status">Loading equipment…</p>}>
      <EquipmentContent {...props} />
    </Suspense>
  );
}
