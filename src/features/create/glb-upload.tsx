"use client";

import { useEffect, useRef, useState } from "react";
import { Box } from "lucide-react";
import { ModelViewer } from "@/components/three/model-viewer";
import { validateGlb, validateGlbFile } from "@/lib/import/validate-glb";
import { shrinkGlbTextures } from "./shrink-glb-textures";

type ImportedModel = { file: File; name: string; originalSize: number; revision: number };

/** Single local-import flow: validate, optionally optimise textures, then reuse the viewer. */
export function GlbUpload() {
  const [model, setModel] = useState<ImportedModel | null>(null);
  const [message, setMessage] = useState("");
  const [note, setNote] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [optimise, setOptimise] = useState(true);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const revision = useRef(0);
  useEffect(() => () => { revision.current++; }, []);

  async function choose(file: File | undefined, count = 1) {
    if (!file) return;
    const current = ++revision.current;
    setMessage(""); setNote(""); setPreparing(true); setModel(null); setDragging(false);
    try {
      if (count !== 1) throw new Error("Choose one GLB at a time.");
      validateGlbFile(file);
      const validation = await validateGlb(new Uint8Array(await file.arrayBuffer()));
      let prepared = file;
      const notes: string[] = [];
      if (optimise) {
        try {
          const result = await shrinkGlbTextures(file);
          if (result.resized) {
            // Never hand an invalid repacked model to the viewer. Fall back to
            // the original upload if this browser cannot optimise it safely.
            await validateGlb(new Uint8Array(await result.file.arrayBuffer()));
            prepared = result.file;
            notes.push(`Reduced ${result.resized} high-resolution texture${result.resized > 1 ? "s" : ""} to 2048px. Geometry and model proportions are unchanged.`);
          }
        } catch { notes.push("Texture optimisation was unavailable for this file/browser. Loading your original GLB unchanged; a smaller export may work better on phones."); }
      }
      if (validation.warnings) notes.push(`The model validator reported ${validation.warnings} warning(s). Check material appearance and AR conversion on your device.`);
      if (current !== revision.current) return;
      setModel({ file: prepared, name: file.name, originalSize: file.size, revision: current }); setNote(notes.join(" "));
    } catch (error) {
      if (current === revision.current) setMessage(error instanceof Error ? error.message : "This file could not be read.");
    } finally {
      if (current === revision.current) { setPreparing(false); if (input.current) input.current.value = ""; }
    }
  }
  function remove() { revision.current++; setModel(null); setPreparing(false); setMessage(""); setNote(""); if (input.current) input.current.value = ""; }

  return <section aria-labelledby="glb-heading" className="mt-12 space-y-6 border-t border-border pt-10">
    <div className="max-w-xl">
      <h2 id="glb-heading" className="text-h2 font-semibold">Already made a model in Hi3D?</h2>
      <p className="mt-3 leading-relaxed text-muted">Generate your object on the Hi3D platform, download it as a .glb file, and import it here to explore it in 3D and AR. The file stays in this browser and is not uploaded to a server.</p>
    </div>
    <label className="flex min-h-12 items-center gap-3 text-small text-muted"><input type="checkbox" checked={optimise} disabled={preparing} onChange={event => setOptimise(event.target.checked)} />Optimise large textures for mobile (2048px maximum)</label>
    <div className={`max-w-xl rounded-card border bg-surface p-5 ${dragging ? "border-accent" : "border-border"}`} onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; setDragging(true); }} onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }} onDrop={event => { event.preventDefault(); void choose(event.dataTransfer.files[0], event.dataTransfer.files.length); }}>
      <label htmlFor="glb-file" className="mb-3 block text-small font-semibold">Import 3D Model</label>
      <input ref={input} id="glb-file" type="file" accept=".glb,model/gltf-binary" disabled={preparing} onChange={event => void choose(event.target.files?.[0], event.target.files?.length)} className="block w-full rounded-control border border-border bg-background p-3 text-small file:mr-3 file:rounded-control file:border-0 file:bg-accent file:px-3 file:py-2 file:text-background" aria-describedby="glb-help" />
      <p id="glb-help" className="mt-3 text-small text-muted">.glb only · Up to 50 MB. Select from iPhone Files or drop one file here on desktop. Select another file to replace it. Reloading clears local imports.</p>
    </div>
    <p className="max-w-xl text-small text-muted">Disable optimisation before selecting a file to retain original texture resolution. Material settings, geometry and proportions are preserved in either mode; AR conversion may render materials differently.</p>
    {preparing && <p role="status" className="text-small text-muted">Validating and preparing model…</p>}
    {message && <p role="alert" className="text-small text-error">{message}</p>}
    {note && <p role="status" className="text-small text-muted">{note}</p>}
    {model ? <>
      <p className="break-words text-small text-muted">Showing: {model.name} · {(model.originalSize / 1048576).toFixed(2)} MB original · {(model.file.size / 1048576).toFixed(2)} MB loaded</p>
      <ModelViewer key={model.revision} file={model.file} alt={`Uploaded 3D model: ${model.name}`} sample={false} />
    </> : !preparing && <div className="flex min-h-40 max-w-xl flex-col items-center justify-center gap-4 rounded-card border border-border bg-surface p-5 text-muted"><Box size={48} strokeWidth={1} aria-hidden="true" /><p className="text-small">Your uploaded model will appear here.</p></div>}
    {(model || preparing) && <button type="button" onClick={remove} className="block min-h-12 text-small text-muted underline">{preparing ? "Cancel import" : "Remove model"}</button>}
  </section>;
}
