import { createHash } from "node:crypto";
import { authorizeLive } from "@/lib/generation/access";
import { GenerationError } from "@/lib/generation/errors";
import { createHi3dClient } from "@/lib/generation/hi3d";
import { makeHandle, readHandle } from "@/lib/generation/handles";
import { readUpload, validateImage } from "@/lib/generation/validation";
import { SAMPLE_MODEL, type TaskResult } from "@/lib/generation/types";
import { submitOnce } from "@/lib/generation/submission";
import { submissionStore } from "@/lib/generation/store";

// Node.js is the default; explicit runtime config conflicts with Cache Components.
export const maxDuration = 60;
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
function json(data: object, status = 200) { return Response.json(data, { status, headers }); }
function failure(error: unknown) {
  return error instanceof GenerationError ? json({ error: error.message, code: error.code }, error.status) : json({ error: "Generation service unavailable. Check the existing task before retrying.", code: "INTERNAL_ERROR" }, 500);
}
function client() { return createHi3dClient({ accessKey: process.env.HI3D_ACCESS_KEY!, secretKey: process.env.HI3D_SECRET_KEY! }); }

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    const internalUrl = new URL(request.url);
    const host = request.headers.get("host") ?? internalUrl.host;
    const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim() ?? internalUrl.protocol.slice(0, -1);
    // Next may normalize request.url to 0.0.0.0 behind a proxy. The Host header
    // identifies the browser-facing origin; browsers cannot set it via fetch.
    if (!origin || origin !== `${protocol}://${host}`) throw new GenerationError(403, "ORIGIN", "Submit from the RUANG application on this same origin.");
    // Mode comes from a header so paid-access checks precede multipart parsing.
    const mode = request.headers.get("x-objex-mode");
    if (mode !== "mock" && mode !== "live") throw new GenerationError(400, "MODE", "Select Mock or Live Mode.");
    if (mode === "live") authorizeLive(request.headers.get("x-objex-access"));
    const requestId = request.headers.get("idempotency-key") ?? "";
    if (!/^[a-f0-9-]{36}$/i.test(requestId)) throw new GenerationError(400, "REQUEST_ID", "A valid submission ID is required.");
    const form = await readUpload(request);
    const image = form.get("image");
    if (!(image instanceof File)) throw new GenerationError(400, "IMAGE_REQUIRED", "Choose an image first.");
    const bytes = await validateImage(image);
    if (mode === "mock") {
      const handle = makeHandle({ mode, id: requestId, createdAt: Date.now() });
      return json({ handle, mode, state: "queued" } satisfies TaskResult, 202);
    }
    const hash = createHash("sha256").update("hi3dv3.0:2048quality:both:glb:pbr:1:").update(bytes).digest("hex");
    const task = await submitOnce(submissionStore, hash, requestId, () => client().submit(image));
    return json({ handle: makeHandle({ mode, ...task }), mode, state: "queued" } satisfies TaskResult, 202);
  } catch (error) { return failure(error); }
}

export async function GET(request: Request) {
  try {
    const handle = new URL(request.url).searchParams.get("task") ?? "";
    const claim = readHandle(handle);
    if (claim.mode === "mock") {
      const elapsed = Date.now() - claim.createdAt;
      const state = elapsed < 1500 ? "queued" : elapsed < 4500 ? "generating" : "completed";
      return json({ handle, mode: "mock", state, ...(state === "completed" ? { modelUrl: SAMPLE_MODEL } : {}), message: "Mock Mode returns the licensed sample chair, not a model generated from your image." } satisfies TaskResult);
    }
    // A signed, expiring task capability grants read-only access to this task.
    // It cannot submit a new generation or be changed to another task ID.
    const result = await client().query(claim.id);
    const state = { created: "queued", queueing: "queued", processing: "generating", success: "completed", failed: "failed" }[result.state] as TaskResult["state"];
    return json({ handle, mode: "live", state, ...(result.modelUrl ? { modelUrl: result.modelUrl, refreshAfter: Date.now() + 55 * 60000 } : {}), ...(state === "failed" ? { message: "Hi3D generation failed. Inspect the existing task before deciding to submit again." } : {}) } satisfies TaskResult);
  } catch (error) { return failure(error); }
}
