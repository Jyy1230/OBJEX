import type { Metadata } from "next";
import { Suspense } from "react";
import { validId } from "@/features/spatial/store";
import { PreviewPage } from "@/features/preview/preview-page";

export const metadata: Metadata = { title: "3D Preview" };
async function Preview({
  searchParams,
}: {
  searchParams: Promise<{
    task?: string | string[];
    equipment?: string | string[];
    sample?: string | string[];
  }>;
}) {
  const { task, equipment, sample } = await searchParams;
  return (
    <PreviewPage
      sample={sample === "true"}
      task={typeof task === "string" ? task : undefined}
      equipmentId={validId(equipment) ? equipment : undefined}
    />
  );
}
export default function Page(props: {
  searchParams: Promise<{
    task?: string | string[];
    equipment?: string | string[];
    sample?: string | string[];
  }>;
}) {
  return (
    <Suspense fallback={<p role="status">Loading preview…</p>}>
      <Preview {...props} />
    </Suspense>
  );
}
