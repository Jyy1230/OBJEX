import { Suspense } from "react";
import { redirect } from "next/navigation";
import { validId } from "@/features/spatial/store";
export const metadata = { title: "Equipment planning" };
type Params = Promise<Record<string, string | string[] | undefined>>;
async function LegacyDoorway({ searchParams }: { searchParams: Params }) {
  const q = await searchParams;
  const id =
    typeof q.equipment === "string" && validId(q.equipment) ? q.equipment : "";
  return redirect(
    id
      ? "/space-fit?equipment=" +
          encodeURIComponent(id) +
          (q.resume === "true" ? "&resume=true" : "")
      : "/my-plan",
  );
}
export default function Page({ searchParams }: { searchParams: Params }) {
  return (
    <Suspense fallback={<p role="status">Opening your equipment plan…</p>}>
      <LegacyDoorway searchParams={searchParams} />
    </Suspense>
  );
}
