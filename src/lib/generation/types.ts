export type GenerationMode = "mock" | "live";
export type GenerationState = "uploading" | "queued" | "generating" | "completed" | "failed";
export type TaskResult = {
  handle: string;
  mode: GenerationMode;
  state: Exclude<GenerationState, "uploading">;
  modelUrl?: string;
  refreshAfter?: number;
  message?: string;
};
export const SAMPLE_MODEL = "/models/sheen-chair/SheenChair.glb";
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
