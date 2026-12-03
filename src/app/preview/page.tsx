import type { Metadata } from "next";
import { PreviewPage } from "@/features/preview/preview-page";

export const metadata: Metadata = { title: "3D Preview" };
export default function Page() { return <PreviewPage />; }
