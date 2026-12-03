"use client";

import { useEffect, useRef, useState } from "react";
import { Box } from "lucide-react";
import { ModelViewer } from "@/components/three/model-viewer";
import { shrinkGlbTextures } from "./shrink-glb-textures";

const MAX_GLB_BYTES = 50 * 1024 * 1024;

/** Reads the 12-byte GLB header: magic "glTF" and container version 2. */
async function isGlb(file: File) {
  const header = new DataView(await file.slice(0, 12).arrayBuffer());
  return header.byteLength === 12 && header.getUint32(0, true) === 0x46546c67 && header.getUint32(4, true) === 2;
}

/** Loads a .glb exported from Hi3D (or any tool) into the viewer. The file never leaves the browser. */
export function GlbUpload() {
  const [model, setModel] = useState<{ url: string; name: string } | null>(null);
  const [message, setMessage] = useState("");
  const [note, setNote] = useState("");
  const [preparing, setPreparing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const current = useRef<string | null>(null);

  useEffect(() => () => { if (current.current) URL.revokeObjectURL(current.current); }, []);

  function replace(next: { url: string; name: string } | null) {
    if (current.current) URL.revokeObjectURL(current.current);
    current.current = next?.url ?? null;
    setModel(next);
  }

  async function choose(file: File | undefined) {
    setMessage(""); setNote("");
    if (!file) return;
    try {
      if (!file.name.toLowerCase().endsWith(".glb") || file.size === 0 || file.size > MAX_GLB_BYTES) throw new Error("Choose a non-empty .glb file up to 50 MB.");
      if (!(await isGlb(file))) throw new Error("This file is not a valid binary glTF (.glb). Export the model from Hi3D as GLB and try again.");
      setPreparing(true);
      let prepared = file;
      try {
        const result = await shrinkGlbTextures(file);
        prepared = result.file;
        if (result.resized) setNote(`Reduced ${result.resized} high-resolution texture${result.resized > 1 ? "s" : ""} to 2048px so the model fits in your device's graphics memory.`);
      } catch { /* Fall back to the original file if textures cannot be processed. */ }
      replace({ url: URL.createObjectURL(prepared), name: file.name });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "This file could not be read.");
    } finally {
      setPreparing(false);
      if (input.current) input.current.value = "";
    }
  }

  return <section aria-labelledby="glb-heading" className="mt-12 space-y-6 border-t border-border pt-10">
    <div className="max-w-xl">
      <h2 id="glb-heading" className="text-h2 font-semibold">Already made a model in Hi3D?</h2>
      <p className="mt-3 leading-relaxed text-muted">Generate your object on the Hi3D platform, download it as a .glb file, and upload it here to explore it in 3D and AR. The file stays on your device and is not uploaded to a server.</p>
    </div>
    <label htmlFor="glb-file" className="block text-small font-semibold">3D model file</label>
    <input ref={input} id="glb-file" type="file" accept=".glb,model/gltf-binary" disabled={preparing} onChange={event => void choose(event.target.files?.[0])} className="block w-full max-w-xl rounded-control border border-border bg-surface p-3 text-small file:mr-3 file:rounded-control file:border-0 file:bg-accent file:px-3 file:py-2 file:text-background" aria-describedby="glb-help" />
    <p id="glb-help" className="text-small text-muted">.glb only · Up to 50 MB. Select another file to replace it.</p>
    {preparing && <p role="status" className="text-small text-muted">Preparing model…</p>}
    {message && <p role="alert" className="text-small text-error">{message}</p>}
    {note && <p role="status" className="text-small text-muted">{note}</p>}
    {model ? <>
      <p className="break-words text-small text-muted">Showing: {model.name}</p>
      <ModelViewer key={model.url} src={model.url} alt={`Uploaded 3D model: ${model.name}`} sample={false} />
      <button type="button" onClick={() => replace(null)} className="block min-h-12 text-small text-muted underline">Remove model</button>
    </> : <div className="flex min-h-40 max-w-xl flex-col items-center justify-center gap-4 rounded-card border border-border bg-surface p-5 text-muted"><Box size={48} strokeWidth={1} aria-hidden="true" /><p className="text-small">Your uploaded model will appear here.</p></div>}
  </section>;
}
