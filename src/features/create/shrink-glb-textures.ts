/**
 * Hi3D can export 8192px textures, which unpack to ~340 MB of GPU memory each and
 * crash WebGL on laptops and phones. This rebuilds a GLB in the browser with any
 * embedded texture larger than `maxSize` downscaled. Geometry is untouched.
 */
type Json = {
  images?: { bufferView?: number; mimeType?: string }[];
  bufferViews: { buffer: number; byteOffset?: number; byteLength: number; byteStride?: number; target?: number }[];
  buffers?: { byteLength: number; uri?: string }[];
  extensionsUsed?: string[];
};

const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;
const pad4 = (n: number) => (4 - (n % 4)) % 4;

export async function shrinkGlbTextures(file: File, maxSize = 2048, resize: TextureResizer = resizeTexture): Promise<{ file: File; resized: number }> {
  const data = await file.arrayBuffer();
  const view = new DataView(data);
  const jsonLength = view.getUint32(12, true);
  if (view.getUint32(16, true) !== JSON_CHUNK) return { file, resized: 0 };
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, jsonLength))) as Json;
  const binHeader = 20 + jsonLength;
  if (binHeader + 8 > data.byteLength || view.getUint32(binHeader + 4, true) !== BIN_CHUNK) return { file, resized: 0 };
  const binStart = binHeader + 8;
  // Meshopt extension offsets reference the original binary directly. Do not
  // relocate those buffers, or drop unknown chunks, during texture optimisation.
  if (json.extensionsUsed?.includes("EXT_meshopt_compression") || binStart + view.getUint32(binHeader, true) !== data.byteLength) return { file, resized: 0 };
  // Only single-buffer GLBs with embedded images are rebuilt; anything else is left as is.
  if ((json.buffers?.length ?? 0) !== 1 || json.bufferViews.some(bv => bv.buffer !== 0)) return { file, resized: 0 };

  const replacements = new Map<number, Uint8Array>();
  for (const image of json.images ?? []) {
    if (image.bufferView === undefined || replacements.has(image.bufferView)) continue;
    const bv = json.bufferViews[image.bufferView];
    const bytes = new Uint8Array(data, binStart + (bv.byteOffset ?? 0), bv.byteLength);
    const type = image.mimeType ?? "image/png";
    if (!["image/png", "image/jpeg", "image/webp"].includes(type)) continue;
    const resized = await resize(bytes, type, maxSize);
    if (!resized) continue;
    replacements.set(image.bufferView, resized.bytes);
    for (const shared of json.images ?? []) {
      if (shared.bufferView === image.bufferView) shared.mimeType = resized.mimeType;
    }
  }
  if (replacements.size === 0) return { file, resized: 0 };

  // Repack every buffer view, keeping 4-byte alignment.
  const parts: Uint8Array[] = [];
  let offset = 0;
  json.bufferViews = json.bufferViews.map((bv, index) => {
    const chunk = replacements.get(index) ?? new Uint8Array(data, binStart + (bv.byteOffset ?? 0), bv.byteLength);
    const padding = pad4(offset);
    if (padding) { parts.push(new Uint8Array(padding)); offset += padding; }
    const next = { ...bv, byteOffset: offset, byteLength: chunk.byteLength };
    parts.push(chunk); offset += chunk.byteLength;
    return next;
  });
  const binPadding = pad4(offset);
  if (binPadding) { parts.push(new Uint8Array(binPadding)); offset += binPadding; }
  json.buffers = [{ byteLength: offset }];

  const jsonText = new TextEncoder().encode(JSON.stringify(json));
  const jsonPadded = new Uint8Array(jsonText.byteLength + pad4(jsonText.byteLength)).fill(0x20);
  jsonPadded.set(jsonText);
  const total = 12 + 8 + jsonPadded.byteLength + 8 + offset;
  const header = new DataView(new ArrayBuffer(28));
  header.setUint32(0, 0x46546c67, true); header.setUint32(4, 2, true); header.setUint32(8, total, true);
  header.setUint32(12, jsonPadded.byteLength, true); header.setUint32(16, JSON_CHUNK, true);
  const binChunkHeader = new DataView(new ArrayBuffer(8));
  binChunkHeader.setUint32(0, offset, true); binChunkHeader.setUint32(4, BIN_CHUNK, true);
  const blob = new Blob([new Uint8Array(header.buffer, 0, 20), jsonPadded, binChunkHeader, ...parts] as BlobPart[], { type: "model/gltf-binary" });
  return { file: new File([blob], file.name, { type: "model/gltf-binary" }), resized: replacements.size };
}

export type TextureResizer = (bytes: Uint8Array<ArrayBuffer>, type: string, maxSize: number) => Promise<{ bytes: Uint8Array<ArrayBuffer>; mimeType: string } | null>;

async function resizeTexture(bytes: Uint8Array<ArrayBuffer>, type: string, maxSize: number) {
  if (typeof createImageBitmap !== "function") throw new Error("Image decoding unavailable");
  const probe = await createImageBitmap(new Blob([bytes], { type }));
  const { width, height } = probe;
  probe.close();
  if (Math.max(width, height) <= maxSize) return null;
  const scale = maxSize / Math.max(width, height);
  const bitmap = await createImageBitmap(new Blob([bytes], { type }), { resizeWidth: Math.max(1, Math.round(width * scale)), resizeHeight: Math.max(1, Math.round(height * scale)), resizeQuality: "high" });
  const outType = type === "image/jpeg" ? "image/jpeg" : "image/png";
  let blob: Blob;
  try {
    if (typeof OffscreenCanvas !== "undefined") {
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas unavailable");
      context.drawImage(bitmap, 0, 0);
      blob = await canvas.convertToBlob({ type: outType, quality: 0.88 });
    } else {
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width; canvas.height = bitmap.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas unavailable");
      context.drawImage(bitmap, 0, 0);
      blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error("Encoding failed")), outType, 0.88));
    }
  } finally { bitmap.close(); }
  return { bytes: new Uint8Array(await blob.arrayBuffer()), mimeType: outType };
}
