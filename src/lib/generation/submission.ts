import "server-only";
import { GenerationError } from "./errors";

export type SubmissionStore = {
  reserve(key: string, requestId: string): Promise<boolean>;
  result(key: string): Promise<{ id: string; createdAt: number } | null>;
  complete(key: string, result: { id: string; createdAt: number }): Promise<void>;
};
/** Reserve before paid work. Locks are intentionally retained on EVERY failure. */
export async function submitOnce(store: SubmissionStore, key: string, requestId: string, submit: () => Promise<string>) {
  if (!await store.reserve(key, requestId)) {
    const existing = await store.result(key);
    if (existing) return existing;
    throw new GenerationError(409, "SUBMISSION_LOCKED", "This image already has a submission in progress or an uncertain outcome. Check the original task/Hi3D records; do not submit again.");
  }
  const id = await submit();
  const result = { id, createdAt: Date.now() };
  try { await store.complete(key, result); }
  catch { throw new GenerationError(503, "RECORD_UNCERTAIN", "Hi3D accepted the task, but its local record could not be saved. Ask the operator to recover it from Hi3D task records. Do not resubmit."); }
  return result;
}
