import { strFromU8, unzipSync } from "fflate";

export function isIOSQuickLookDevice(userAgent: string, platform: string, touchPoints: number) {
  return /iPad|iPhone|iPod/.test(userAgent) || (platform === "MacIntel" && touchPoints > 1);
}

/** Build an AR-only copy. The original web-viewer file/binary data is untouched. */
export function makeQuickLookGlb(bytes: Uint8Array): { bytes: Uint8Array<ArrayBuffer>; adaptedMaterials: number } {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 20 || view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2 || view.getUint32(8, true) !== bytes.length || view.getUint32(16, true) !== 0x4e4f534a) throw new Error("The imported GLB is not ready for AR conversion.");
  const length = view.getUint32(12, true);
  if (length % 4 || 20 + length > bytes.length) throw new Error("Invalid GLB scene length.");
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + length)));
  let adaptedMaterials = 0;
  for (const material of json.materials ?? []) {
    if (material.extensions?.KHR_materials_unlit === undefined) continue;
    // USDZExporter skips MeshBasicMaterial entirely. Removing just this extension
    // gives GLTFLoader a MeshStandardMaterial, with the same texture/color/alpha.
    delete material.extensions.KHR_materials_unlit;
    if (Object.keys(material.extensions).length === 0) delete material.extensions;
    material.pbrMetallicRoughness ??= {};
    material.pbrMetallicRoughness.metallicFactor = 0;
    material.pbrMetallicRoughness.roughnessFactor = 1;
    adaptedMaterials++;
  }
  if (!adaptedMaterials) return { bytes: Uint8Array.from(bytes), adaptedMaterials: 0 };
  for (const field of ["extensionsUsed", "extensionsRequired"]) {
    if (Array.isArray(json[field])) {
      json[field] = json[field].filter((name: string) => name !== "KHR_materials_unlit");
      if (json[field].length === 0) delete json[field];
    }
  }
  const encoded = new TextEncoder().encode(JSON.stringify(json));
  const paddedLength = Math.ceil(encoded.length / 4) * 4;
  const tail = bytes.subarray(20 + length);
  const output = new Uint8Array(20 + paddedLength + tail.length);
  const outView = new DataView(output.buffer);
  output.set(bytes.subarray(0, 20));
  outView.setUint32(8, output.length, true); outView.setUint32(12, paddedLength, true);
  output.fill(32, 20, 20 + paddedLength); output.set(encoded, 20); output.set(tail, 20 + paddedLength);
  return { bytes: output, adaptedMaterials };
}

/** A ZIP signature alone is insufficient: the old exporter could emit an empty scene. */
export function inspectUsdz(bytes: Uint8Array) {
  let layers: Record<string, Uint8Array>;
  try { layers = unzipSync(bytes, { filter: entry => entry.name.endsWith(".usda") }); }
  catch { throw new Error("iOS AR conversion did not produce a readable USDZ file."); }
  const root = layers["model.usda"];
  if (!root) throw new Error("iOS AR conversion is missing its root scene.");
  const rootText = strFromU8(root);
  const geometries = Object.entries(layers).filter(([name, data]) => name.startsWith("geometries/") && /def Mesh\s/.test(strFromU8(data)) && /point3f\[\] points\s*=\s*\[\s*\(/.test(strFromU8(data)));
  if (!geometries.length || !/references\s*=/.test(rootText)) throw new Error("This model converted to an empty iOS AR scene. Re-export with PBR materials; the original model remains available in 3D.");
  for (const [name] of geometries) {
    if (!rootText.includes(name)) throw new Error("iOS AR geometry is not connected to its scene.");
  }
  return { geometryCount: geometries.length, bytes: bytes.byteLength };
}

export type ConversionViewer = HTMLElement & { loaded: boolean; updateComplete: Promise<unknown>; src: string | null; prepareUSDZ(): Promise<string> };
export type PreparedUsdz = { url: string; adaptedMaterials: number; geometryCount: number; bytes: number; dispose(): void };

/** DOM-only caller. No scene symbols/private model-viewer internals or sample fallback. */
export async function prepareImportedUsdz(viewer: ConversionViewer, file: File, signal: AbortSignal): Promise<PreparedUsdz> {
  let temporary: ConversionViewer | undefined;
  let glbUrl: string | undefined;
  let generatedUrl: string | undefined;
  const abort = () => { if (signal.aborted) throw new DOMException("AR preparation cancelled", "AbortError"); };
  try {
    abort();
    if (!viewer.loaded) throw new Error("Wait until the imported model has finished loading before preparing AR.");
    await viewer.updateComplete;
    const compatible = makeQuickLookGlb(new Uint8Array(await file.arrayBuffer()));
    abort();
    let source = viewer;
    if (compatible.adaptedMaterials) {
      temporary = document.createElement("model-viewer") as unknown as ConversionViewer;
      temporary.setAttribute("loading", "eager");
      temporary.setAttribute("reveal", "auto");
      temporary.setAttribute("ar-usdz-max-texture-size", "2048");
      temporary.setAttribute("aria-hidden", "true");
      temporary.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none;z-index:-1";
      // It must intersect the viewport for model-viewer's load/render readiness;
      // display:none/offscreen would leave its first rendered frame pending.
      // Set scale before loading. A post-load scale edit triggers an upstream
      // model-viewer 4.4 ARRenderer error when no AR scene is active.
      temporary.setAttribute("scale", viewer.getAttribute("scale") ?? "1 1 1");
      glbUrl = URL.createObjectURL(new Blob([compatible.bytes], { type: "model/gltf-binary" }));
      await waitForModel(temporary, glbUrl, signal);
      await temporary.updateComplete;
      source = temporary;
    }
    abort();
    if (typeof source.prepareUSDZ !== "function") throw new Error("This viewer cannot prepare an iOS AR asset.");
    // Clamp only the conversion's texture size; never resize geometry/axes.
    const previousLimit = source.getAttribute("ar-usdz-max-texture-size");
    try {
      source.setAttribute("ar-usdz-max-texture-size", "2048");
      await source.updateComplete;
      generatedUrl = await source.prepareUSDZ();
    } finally {
      if (previousLimit === null) source.removeAttribute("ar-usdz-max-texture-size");
      else source.setAttribute("ar-usdz-max-texture-size", previousLimit);
    }
    abort();
    if (!generatedUrl?.startsWith("blob:")) throw new Error("The iOS AR converter did not return a local USDZ asset.");
    const response = await fetch(generatedUrl, { signal });
    if (!response.ok) throw new Error("The prepared iOS AR asset could not be read.");
    const info = inspectUsdz(new Uint8Array(await response.arrayBuffer()));
    abort();
    const url = generatedUrl;
    generatedUrl = undefined; // ownership transfers to the mounted viewer
    return { url, ...info, adaptedMaterials: compatible.adaptedMaterials, dispose: () => URL.revokeObjectURL(url) };
  } finally {
    if (generatedUrl) URL.revokeObjectURL(generatedUrl);
    temporary?.remove();
    if (glbUrl) URL.revokeObjectURL(glbUrl);
  }
}

function waitForModel(element: ConversionViewer, url: string, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const finish = (error?: Error) => {
      clearTimeout(timer); element.removeEventListener("load", loaded); element.removeEventListener("error", failed); signal.removeEventListener("abort", cancelled);
      if (error) reject(error); else resolve();
    };
    const loaded = () => finish();
    const failed = () => finish(new Error("The iOS-compatible copy could not be loaded. Your original GLB remains unchanged."));
    const cancelled = () => finish(new DOMException("AR preparation cancelled", "AbortError"));
    const timer = setTimeout(() => finish(new Error("iOS AR preparation timed out. Try a smaller GLB export.")), 60000);
    element.addEventListener("load", loaded); element.addEventListener("error", failed); signal.addEventListener("abort", cancelled, { once: true });
    if (signal.aborted) { cancelled(); return; }
    element.src = url;
    document.body.append(element);
  });
}
