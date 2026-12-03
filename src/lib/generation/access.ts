import "server-only";
import { timingSafeEqual } from "node:crypto";
import { GenerationError } from "./errors";

export function liveEnabled() {
  return process.env.HI3D_MOCK_MODE === "false" &&
    Boolean(process.env.HI3D_ACCESS_KEY && process.env.HI3D_SECRET_KEY &&
      (process.env.OBJEX_LIVE_ACCESS_TOKEN?.length ?? 0) >= 32 && process.env.BLOB_READ_WRITE_TOKEN);
}
export function authorizeLive(provided: string | null) {
  if (!liveEnabled()) throw new GenerationError(403, "LIVE_DISABLED", "Live generation is locked by the server. Use Mock Mode.");
  const expected = Buffer.from(process.env.OBJEX_LIVE_ACCESS_TOKEN!);
  const received = Buffer.from(provided ?? "");
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
    throw new GenerationError(403, "ACCESS_DENIED", "A valid operator access token is required for Live Mode.");
  }
}
