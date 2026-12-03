import type { Metadata } from "next";
import { Suspense } from "react";
import { validId } from "@/features/spatial/store";
import { PreviewPage } from "@/features/preview/preview-page";

export const metadata: Metadata = { title: "3D Preview" };
async function Preview({ searchParams }: { searchParams: Promise<{ task?: string | string[]; equipment?: string | string[] }> }) {
  const { task, equipment } = await searchParams;
  return <PreviewPage task={typeof task === "string" ? task : undefined} equipmentId={validId(equipment)?equipment:undefined} />;
}
export default function Page(props: { searchParams: Promise<{ task?: string | string[]; equipment?: string | string[] }> }) {
  return <Suspense fallback={<p role="status">Loading preview…</p>}><Preview {...props} /></Suspense>;
}
