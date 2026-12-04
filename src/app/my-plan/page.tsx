import { Suspense } from "react";
import { MyPlan } from "@/features/planning/workspace";
export const metadata = { title: "My Plan" };
export default function Page() {
  return (
    <Suspense fallback={<p role="status">Loading your plan…</p>}>
      <MyPlan />
    </Suspense>
  );
}
