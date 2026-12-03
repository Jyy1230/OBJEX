import type { Metadata } from "next";
import { Catalogue } from "@/features/planning/workspace";
export const metadata: Metadata = { title: "Equipment" };
export default function Page() { return <Catalogue />; }
