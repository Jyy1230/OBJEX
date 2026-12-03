"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ImagePlus } from "lucide-react";
import { Button, primaryActionClass } from "@/components/ui/button";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, type GenerationMode, type GenerationState, type TaskResult } from "@/lib/generation/types";

type SavedTask = { handle: string; mode: GenerationMode };
const SESSION_KEY = "objex:active-generation:v1";
const labels: Record<GenerationState, string> = { uploading: "Uploading", queued: "Queued", generating: "Generating", completed: "Completed", failed: "Failed" };
function saveTask(task: SavedTask) { try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(task)); } catch { /* Current session still works without storage. */ } }

export function CreateWorkspace({ liveAvailable }: { liveAvailable: boolean }) {
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<GenerationMode>("mock");
  const [access, setAccess] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [task, setTask] = useState<SavedTask | null>(null);
  const [state, setState] = useState<GenerationState | null>(null);
  const [message, setMessage] = useState("");
  const [polling, setPolling] = useState(false);
  const [validating, setValidating] = useState(false);
  const submitting = useRef(false);
  const selection = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const requestId = useRef<string | null>(null);
  const inFlight = state === "uploading" || polling;

  useEffect(() => {
    const restore = setTimeout(() => {
      try {
        const raw = sessionStorage.getItem(SESSION_KEY);
        const saved = raw ? JSON.parse(raw) : null;
        if (saved && typeof saved.handle === "string" && ["mock", "live"].includes(saved.mode)) { setTask(saved); setMode(saved.mode); setState("queued"); setPolling(true); }
      } catch { /* Ignore invalid/disabled storage. */ }
    }, 0);
    return () => clearTimeout(restore);
  }, []);

  useEffect(() => {
    if (!task || !polling) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const started = Date.now();
    const poll = async () => {
      try {
        const response = await fetch(`/api/generation?task=${encodeURIComponent(task.handle)}`, { cache: "no-store", signal: controller.signal });
        const result = await response.json() as TaskResult & { error?: string };
        if (!response.ok) throw new Error(result.error ?? "Could not check this task.");
        if (controller.signal.aborted) return;
        setState(result.state);
        setMessage(result.message ?? "");
        if (result.state === "completed" || result.state === "failed") { setPolling(false); return; }
        if (Date.now() - started > 10 * 60000) { setPolling(false); setMessage("Waiting paused after 10 minutes. Resume checking this same task; no new generation is needed."); return; }
        timer = setTimeout(poll, task.mode === "mock" ? 1000 : 5000);
      } catch (error) {
        if (controller.signal.aborted) return;
        setPolling(false);
        setMessage(error instanceof Error ? error.message : "Task check failed. Resume checking the same task.");
      }
    };
    timer = setTimeout(poll, task.mode === "mock" ? 700 : 5000);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [task, polling]);

  async function chooseFile(next: File | undefined) {
    const revision = ++selection.current;
    setMessage("");
    if (!next) return;
    if (!IMAGE_TYPES.includes(next.type) || next.size === 0 || next.size > MAX_IMAGE_BYTES) { setMessage("Choose a non-empty PNG, JPEG or WebP image up to 3 MB."); if (input.current) input.current.value = ""; return; }
    setValidating(true);
    try {
      const bitmap = await createImageBitmap(next);
      const valid = bitmap.width * bitmap.height <= 16_000_000;
      bitmap.close();
      if (!valid) throw new Error("Choose an image up to 16 megapixels.");
      if (revision !== selection.current) return;
      setFile(next); setTask(null); setState(null); requestId.current = null;
    } catch (error) { if (revision === selection.current) setMessage(error instanceof Error ? error.message : "This image cannot be decoded. Choose another image."); }
    finally { if (revision === selection.current) { setValidating(false); if (input.current) input.current.value = ""; } }
  }

  async function submit() {
    if (!file || submitting.current || task || validating) return;
    submitting.current = true;
    setState("uploading"); setMessage("");
    requestId.current ??= crypto.randomUUID();
    try {
      const form = new FormData(); form.set("image", file);
      const response = await fetch("/api/generation", { method: "POST", headers: { "x-objex-mode": mode, "idempotency-key": requestId.current, ...(mode === "live" ? { "x-objex-access": access } : {}) }, body: form });
      const result = await response.json() as TaskResult & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Submission could not be confirmed. Do not automatically resubmit.");
      const saved = { handle: result.handle, mode: result.mode };
      saveTask(saved); setTask(saved); setState(result.state); setPolling(true);
    } catch (error) {
      setState("failed");
      setMessage(error instanceof Error ? error.message : "Submission outcome is uncertain. Check Hi3D records before trying again.");
    } finally { submitting.current = false; setAccess(""); }
  }

  function reset() {
    if (inFlight) return;
    setFile(null); setTask(null); setState(null); setMessage(""); setConfirmed(false); requestId.current = null;
    try { sessionStorage.removeItem(SESSION_KEY); } catch { /* no storage */ }
  }

  return <>
    <div className="mb-8 max-w-xl"><p className="mb-4 text-caption font-semibold uppercase tracking-widest text-accent">Developer tools / Image generation</p><h1 className="text-h1 font-bold sm:text-display">Image-to-3D testing</h1><p className="mt-4 leading-relaxed text-muted">Preserved generation workflow for regression testing. Mock Mode is the default; live generation remains server-gated.</p></div>
    <div className="grid items-start gap-8 md:grid-cols-2">
      <section className="space-y-6" aria-label="Image generation settings">
        <fieldset disabled={inFlight || Boolean(task)} className="space-y-3"><legend className="mb-3 text-small font-semibold">Generation mode</legend>
          <label className="flex min-h-12 items-center gap-3"><input type="radio" name="mode" value="mock" checked={mode === "mock"} onChange={() => { setMode("mock"); setConfirmed(false); }} className="accent-accent" />Mock Mode · No API credits</label>
          <label className="flex min-h-12 items-center gap-3"><input type="radio" name="mode" value="live" checked={mode === "live"} disabled={!liveAvailable} onChange={() => setMode("live")} className="accent-accent" />Live Mode · Paid Hi3D generation</label>
        </fieldset>
        <p className="rounded-card border border-border bg-surface p-5 text-small leading-relaxed text-muted">{mode === "mock" ? "Mock Mode validates your upload, demonstrates the task states and returns the licensed Sheen Chair sample. It does not generate a model from your image and never contacts Hi3D." : "Live Mode sends your image to Hi3D and can consume credits. A server-side operator token and submission guard are required."}{!liveAvailable && " Live Mode is locked by the server."}</p>
        {mode === "live" && !task && <div className="space-y-4"><label className="block text-small">Operator access token<input type="password" autoComplete="off" value={access} onChange={event => setAccess(event.target.value)} disabled={inFlight} className="mt-2 block min-h-12 w-full rounded-control border border-border bg-surface px-4" /></label><label className="flex items-start gap-3 text-small text-muted"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} disabled={inFlight} className="mt-1" />I authorise one paid submission of this image to Hi3D.</label></div>}
        <label htmlFor="reference-image" className="block text-small font-semibold">Reference image</label>
        <input ref={input} id="reference-image" type="file" accept="image/png,image/jpeg,image/webp" disabled={inFlight || validating || Boolean(task)} onChange={event => void chooseFile(event.target.files?.[0])} className="block w-full rounded-control border border-border bg-surface p-3 text-small file:mr-3 file:rounded-control file:border-0 file:bg-accent file:px-3 file:py-2 file:text-background disabled:opacity-50" aria-describedby="upload-help" />
        <p id="upload-help" className="text-small text-muted">PNG, JPEG or WebP · Up to 3 MB and 16 megapixels. Select another image to replace it before submitting. Images are validated again on the server.</p>
        <Button type="button" onClick={() => void submit()} disabled={!file || inFlight || validating || Boolean(task) || (mode === "live" && (!liveAvailable || !access || !confirmed))}>{validating ? "Checking image…" : inFlight ? "Working…" : mode === "mock" ? "Run mock generation" : "Generate 3D model"}</Button>
        {state && <p role="status" aria-live="polite" className="text-small font-semibold text-accent">{mode === "mock" ? "Mock Mode · " : "Live Mode · "}{labels[state]}</p>}
        {message && <p role={state === "failed" ? "alert" : "status"} className="text-small leading-relaxed text-muted">{message}</p>}
        {task && !polling && state !== "completed" && state !== "failed" && <Button onClick={() => { setMessage(""); setPolling(true); }}>Resume status check</Button>}
        {task && state === "completed" && <Link className={primaryActionClass} href={`/preview?task=${encodeURIComponent(task.handle)}`}>Open 3D preview<ArrowRight size={20} aria-hidden="true" /></Link>}
        {(file || task) && !inFlight && <button type="button" onClick={reset} className="block min-h-12 text-small text-muted underline">Clear image and task</button>}
      </section>
      <section className="overflow-hidden rounded-card border border-border bg-surface p-5" aria-label="Selected image preview">
        {file ? <>
          <ReferenceImage file={file} />
          <p className="mt-4 break-words text-small text-muted">{file?.name}</p>
        </> : <div className="flex min-h-64 flex-col items-center justify-center gap-4 text-muted"><ImagePlus size={48} strokeWidth={1} aria-hidden="true" /><p className="text-small">Your reference image will appear here.</p></div>}
      </section>
    </div>

  </>;
}

function ReferenceImage({ file }: { file: File }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  // Recreate the URL when Next reveals a cached route, and revoke on hide/unmount.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={image} alt="Your selected reference image" className="max-h-96 w-full rounded-control object-contain" />;
}
