export const MAX_GLB_BYTES = 50 * 1024 * 1024;
export type GlbSummary = { warnings: number };

export function validateGlbFile(file: Pick<File, "name" | "size">) {
  if (!/\.glb$/i.test(file.name)) throw new Error("Choose a .glb file. Export GLB from Hi3D, not OBJ, ZIP or glTF.");
  if (file.size === 0 || file.size > MAX_GLB_BYTES) throw new Error("Choose a non-empty GLB up to 50 MB. Smaller models work better on phones.");
}

/** Structural checks precede the full Khronos validator; no network resources allowed. */
export async function validateGlb(bytes: Uint8Array): Promise<GlbSummary> {
  if (bytes.byteLength < 20 || bytes.byteLength > MAX_GLB_BYTES) throw new Error("The GLB is empty, truncated or exceeds 50 MB.");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2) throw new Error("This is not a GLB version 2 file.");
  if (view.getUint32(8, true) !== bytes.byteLength) throw new Error("The GLB length does not match its contents. Download or export the file again.");
  let offset = 12;
  let document: Record<string, unknown> | undefined;
  let binarySeen = false;
  while (offset < bytes.byteLength) {
    if (offset + 8 > bytes.byteLength) throw new Error("The GLB has a truncated chunk header.");
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const start = offset + 8;
    if (length % 4 !== 0 || start + length > bytes.byteLength) throw new Error("The GLB has invalid chunk lengths or alignment.");
    if (offset === 12 && type !== 0x4e4f534a) throw new Error("The GLB must start with its JSON scene description.");
    if (type === 0x4e4f534a) {
      if (document) throw new Error("The GLB contains more than one JSON chunk.");
      try { document = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(start, start + length))); }
      catch { throw new Error("The GLB scene description is invalid JSON."); }
    } else if (type === 0x004e4942) {
      if (binarySeen) throw new Error("The GLB contains more than one binary chunk.");
      binarySeen = true;
    }
    offset = start + length;
  }
  if (!document || typeof document !== "object" || Array.isArray(document)) throw new Error("The GLB has no valid scene description.");
  // Check URI properties throughout the document, including extension resources.
  // Self-contained GLBs can use embedded binary or data URIs, never remote files.
  function embeddedOnly(value: unknown): void {
    if (!value || typeof value !== "object") return;
    for (const [key, item] of Object.entries(value)) {
      if (key === "uri" && (typeof item !== "string" || !/^data:(application\/octet-stream|application\/gltf-buffer|image\/(png|jpeg|webp|ktx2));base64,[A-Za-z0-9+/=\s]+$/i.test(item))) throw new Error("This GLB references external files. Re-export it with textures and buffers embedded in one GLB.");
      embeddedOnly(item);
    }
  }
  embeddedOnly(document);
  const meshes = document.meshes;
  if (!Array.isArray(meshes) || meshes.length === 0) throw new Error("This GLB contains no mesh to preview.");
  const { validateBytes } = await import("gltf-validator");
  let report: Awaited<ReturnType<typeof validateBytes>>;
  try {
    report = await validateBytes(bytes, { format: "glb", maxIssues: 64, writeTimestamp: false, externalResourceFunction: async () => { throw new Error("External resources are disabled"); } });
  } catch { throw new Error("The GLB could not be validated. Re-export it as a self-contained GLB 2.0 file."); }
  if (report.issues.numErrors > 0 || report.issues.truncated) {
    const issue = report.issues.messages.find(item => item.severity === 0);
    throw new Error(`The GLB has invalid model data${issue ? ` (${issue.code})` : ""}. Re-export or repair it before importing.`);
  }
  return { warnings: report.issues.numWarnings };
}
