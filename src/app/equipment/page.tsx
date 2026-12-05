import type { Metadata } from "next";
import { Suspense } from "react";
import { EquipmentToolPage } from "@/features/planning/equipment-tools";
export const metadata: Metadata = { title: "Equipment" };
export default function Page() {
  return (
    <Suspense fallback={<p role="status">Loading equipment tools…</p>}>
      <EquipmentToolPage />
    </Suspense>
  );
}
