import type { Metadata } from "next";
import { PlaceholderPage } from "@/features/workspace/placeholder-page";

export const metadata: Metadata = { title: "Create" };
export default function Page() { return <PlaceholderPage page="create" />; }
