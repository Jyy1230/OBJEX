import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CreateWorkspace } from "@/features/create/create-workspace";
import { liveEnabled } from "@/lib/generation/access";

export const metadata: Metadata = { title: "Create" };
async function Workspace() { await connection(); return <CreateWorkspace liveAvailable={liveEnabled()} />; }
export default function Page() { return <Suspense fallback={<p role="status">Loading creation workspace…</p>}><Workspace /></Suspense>; }
