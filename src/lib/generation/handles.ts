import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { GenerationError } from "./errors";
import type { GenerationMode } from "./types";

type Claim = { mode: GenerationMode; id: string; createdAt: number };
function secret(mode: GenerationMode) {
  // Mock claims grant access only to the public sample; never usable for live queries.
  const key = mode === "mock" ? "objex-public-mock-only" : process.env.HI3D_SECRET_KEY;
  if (!key) throw new GenerationError(403, "LIVE_DISABLED", "Live task access is not configured.");
  return key;
}
export function makeHandle(claim: Claim) {
  const body = Buffer.from(JSON.stringify(claim)).toString("base64url");
  return body + "." + createHmac("sha256", secret(claim.mode)).update(body).digest("base64url");
}
export function readHandle(handle: string): Claim {
  try {
    if (handle.length > 2048) throw new Error();
    const [body, signature, extra] = handle.split(".");
    if (!body || !signature || extra) throw new Error();
    const claim = JSON.parse(Buffer.from(body, "base64url").toString()) as Claim;
    if (!["mock", "live"].includes(claim.mode) || typeof claim.id !== "string" || !claim.id || claim.id.length > 256 || !Number.isFinite(claim.createdAt) || claim.createdAt > Date.now() + 30000 || Date.now() - claim.createdAt > 72 * 3600000) throw new Error();
    const expected = createHmac("sha256", secret(claim.mode)).update(body).digest();
    const received = Buffer.from(signature, "base64url");
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) throw new Error();
    return claim;
  } catch { throw new GenerationError(403, "INVALID_TASK", "This task link is invalid or expired. Ask the operator to recover the original task; do not regenerate automatically."); }
}
