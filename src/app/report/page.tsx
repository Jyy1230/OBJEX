import { Suspense } from "react";
import { PreparationReport } from "@/features/spatial/report";
export const metadata = { title: "Equipment report" };
export default function Page() {
  return (
    <Suspense fallback={<p role="status">Loading report…</p>}>
      <PreparationReport />
    </Suspense>
  );
}
