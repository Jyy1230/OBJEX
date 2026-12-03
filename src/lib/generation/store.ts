import "server-only";
import { get, put } from "@vercel/blob";
import type { SubmissionStore } from "./submission";
import { GenerationError } from "./errors";

export const submissionStore: SubmissionStore = {
  async reserve(key, requestId) {
    try {
      await put(`objex/generation/${key}/lock.json`, JSON.stringify({ requestId, createdAt: Date.now() }), { access: "private", addRandomSuffix: false, allowOverwrite: false });
      return true;
    } catch {
      // SDK error classes differ by version. Verify the immutable lock directly;
      // an uncertain successful write must also block, never trigger a paid retry.
      try {
        const lock = await get(`objex/generation/${key}/lock.json`, { access: "private", useCache: false });
        if (lock?.statusCode === 200) return false;
      } catch { /* Fail closed below. */ }
      throw new GenerationError(503, "GUARD_UNAVAILABLE", "The paid-submission guard is unavailable. No generation request was made.");
    }
  },
  async result(key) {
    try {
      const response = await get(`objex/generation/${key}/task.json`, { access: "private", useCache: false });
      if (!response || response.statusCode !== 200) return null;
      const data = await new Response(response.stream).json();
      if (typeof data.id !== "string" || !Number.isFinite(data.createdAt)) throw new Error();
      return { id: data.id, createdAt: data.createdAt };
    } catch { throw new GenerationError(503, "GUARD_UNAVAILABLE", "The saved submission could not be read. Do not resubmit; check task records."); }
  },
  async complete(key, result) {
    await put(`objex/generation/${key}/task.json`, JSON.stringify(result), { access: "private", addRandomSuffix: false, allowOverwrite: false });
  },
};
