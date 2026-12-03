import type { Metadata } from "next";
import { Suspense } from "react";
import { PreviewPage } from "@/features/preview/preview-page";

export const metadata: Metadata = { title: "3D Preview" };
async function Preview({ searchParams }: { searchParams: Promise<{ task?: string | string[] }> }) {
  const { task } = await searchParams;
  return <PreviewPage task={typeof task === "string" ? task : undefined} />;
}
export default function Page(props: { searchParams: Promise<{ task?: string | string[] }> }) {
  return <Suspense fallback={<p role="status">Loading preview…</p>}><Preview {...props} /></Suspense>;
}
