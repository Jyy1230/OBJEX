import "server-only";
import sharp from "sharp";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "./types";
import { GenerationError } from "./errors";

export async function validateImage(file: File) {
  if (file.size === 0 || file.size > MAX_IMAGE_BYTES) throw new GenerationError(400, "IMAGE_SIZE", "Choose a non-empty image up to 3 MB.");
  if (!IMAGE_TYPES.includes(file.type)) throw new GenerationError(400, "IMAGE_TYPE", "Use a PNG, JPEG or WebP image.");
  const bytes = Buffer.from(await file.arrayBuffer());
  try {
    const image = sharp(bytes, { limitInputPixels: 16_000_000, animated: false });
    const metadata = await image.metadata();
    const formats: Record<string, string> = { png: "image/png", jpeg: "image/jpeg", webp: "image/webp" };
    const mime = formats[metadata.format ?? ""];
    if (!metadata.width || !metadata.height || metadata.width * metadata.height > 16_000_000 || (metadata.pages ?? 1) > 1 || mime !== file.type) throw new Error("Invalid image");
    // Decode as well as checking metadata, rejecting truncated/spoofed images.
    await image.resize(1, 1).raw().toBuffer();
  } catch {
    throw new GenerationError(400, "INVALID_IMAGE", "This image is invalid, animated, or exceeds 16 megapixels. Choose another image.");
  }
  return bytes;
}

export async function readUpload(request: Request) {
  const limit = MAX_IMAGE_BYTES + 64 * 1024;
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > limit) throw new GenerationError(413, "UPLOAD_TOO_LARGE", "Upload limit is 3 MB.");
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data;") || !request.body) throw new GenerationError(400, "INVALID_UPLOAD", "Upload an image using multipart form data.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limit) { await reader.cancel(); throw new GenerationError(413, "UPLOAD_TOO_LARGE", "Upload limit is 3 MB."); }
    chunks.push(value);
  }
  try {
    return await new Response(Buffer.concat(chunks), { headers: { "content-type": request.headers.get("content-type")! } }).formData();
  } catch {
    throw new GenerationError(400, "INVALID_UPLOAD", "The image upload could not be read.");
  }
}
