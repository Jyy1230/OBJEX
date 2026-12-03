"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ModelViewer } from "@/components/three/model-viewer";
import { Button } from "@/components/ui/button";
import type { TaskResult } from "@/lib/generation/types";

export function GeneratedPreview({ handle }: { handle: string }) {
  const [task, setTask] = useState<TaskResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [modelError, setModelError] = useState(false);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(async (signal?: AbortSignal) => {
    setLoading(true); setError("");
    try {
      const response = await fetch(`/api/generation?task=${encodeURIComponent(handle)}`, { cache: "no-store", signal });
      const result = await response.json() as TaskResult & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not retrieve the result.");
      if (signal?.aborted) return;
      setTask(result); setModelError(false); setRevision(value => value + 1);
    } catch (problem) { if (!signal?.aborted) setError(problem instanceof Error ? problem.message : "Could not refresh the model link."); }
    finally { if (!signal?.aborted) setLoading(false); }
  }, [handle]);
  useEffect(() => { const controller = new AbortController(); const timer = setTimeout(() => void refresh(controller.signal), 0); return () => { controller.abort(); clearTimeout(timer); }; }, [refresh]);
  useEffect(() => {
    if (!task?.refreshAfter) return;
    const timeout = setTimeout(() => void refresh(), Math.max(0, task.refreshAfter - Date.now()));
    return () => clearTimeout(timeout);
  }, [task, refresh]);
  return <section className="space-y-6">
    <p className="rounded-card border border-border bg-surface p-5 text-small text-muted">{task?.mode === "mock" ? "Mock Mode · Licensed sample chair. This was not generated from your uploaded image." : task?.mode === "live" ? "Live Mode · Hi3D task result. Confirm real product dimensions separately." : "Retrieving task result…"}</p>
    {loading && <p role="status" className="text-small text-muted">Checking the same task for its current model link…</p>}
    {error && <p role="alert" className="text-small text-error">{error}</p>}
    {task?.state === "completed" && task.modelUrl && <ModelViewer key={`${handle}:${revision}`} src={task.modelUrl} alt={task.mode === "mock" ? "Mock sample Sheen Chair" : "Your Hi3D generated object"} sample={task.mode === "mock"} onModelError={() => setModelError(true)} />}
    {task && task.state !== "completed" && <p role="status" className="text-small text-muted">Task state: {task.state}. {task.message} <Link href="/create" className="underline">Return to Create to resume checking.</Link></p>}
    {(modelError || error || task?.mode === "live") && <div className="space-y-3"><Button onClick={() => void refresh()} disabled={loading}>Refresh model link</Button><p className="text-small text-muted">If the signed URL has expired, this checks the original task again. It never creates a generation or consumes generation credits.</p></div>}
    {task?.mode === "mock" && <p className="text-caption text-muted">Sheen Chair © 2020 Wayfair, LLC · Eric Chadwick · <a className="underline" href="/models/sheen-chair/LICENSE.txt">CC0 licence</a>.</p>}
  </section>;
}
