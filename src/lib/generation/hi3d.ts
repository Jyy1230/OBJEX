import "server-only";
import { GenerationError } from "./errors";

const BASE = "https://api.hitem3d.ai/open-api/v1";
type Credentials = { accessKey: string; secretKey: string };
type Data = Record<string, unknown>;

/** Official Hi3D v1 contract. No requests are made until a method is invoked. */
export function createHi3dClient(credentials: Credentials, request: typeof fetch = fetch) {
  async function checked(path: string, options: RequestInit): Promise<Data> {
    let response: Response;
    try { response = await request(BASE + path, { ...options, cache: "no-store", signal: AbortSignal.timeout(45000), redirect: "error" }); }
    catch { throw new GenerationError(502, "UPSTREAM_UNCERTAIN", "Hi3D could not be reached or timed out. Do not submit again: check the existing task or task records first."); }
    let payload: { code?: number | string; data?: Data };
    try { payload = await response.json(); }
    catch { throw new GenerationError(502, "UPSTREAM_INVALID", "Hi3D returned an unreadable response. Do not automatically resubmit."); }
    if (!response.ok || String(payload.code) !== "200") {
      if (String(payload.code) === "30010000") throw new GenerationError(402, "INSUFFICIENT_CREDITS", "Hi3D credit balance is insufficient. Use Mock Mode.");
      if (response.status === 401 || response.status === 403 || String(payload.code) === "40010000") throw new GenerationError(502, "HI3D_AUTH", "Hi3D authentication failed. Ask the operator to check the server credentials.");
      if (response.status === 429) throw new GenerationError(429, "HI3D_RATE_LIMIT", "Hi3D is rate limiting requests. Wait before checking the same task again.");
      // Never forward provider messages: they can contain credentials or signed URLs.
      throw new GenerationError(502, "HI3D_ERROR", "Hi3D rejected the request. Check task records before submitting again.");
    }
    if (!payload.data || typeof payload.data !== "object") throw new GenerationError(502, "UPSTREAM_INVALID", "Hi3D returned incomplete task data.");
    return payload.data;
  }
  async function token() {
    const basic = Buffer.from(`${credentials.accessKey}:${credentials.secretKey}`).toString("base64");
    const data = await checked("/auth/token", { method: "POST", headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/json" } });
    if (typeof data.accessToken !== "string" || !data.accessToken) throw new GenerationError(502, "HI3D_AUTH", "Hi3D did not return an access token.");
    return data.accessToken;
  }
  return {
    async submit(image: File) {
      const bearer = await token();
      const form = new FormData();
      form.set("images", image, `reference.${image.type === "image/jpeg" ? "jpg" : image.type.split("/")[1]}`);
      for (const [key, value] of Object.entries({ request_type: "3", model: "hi3dv3.0", resolution: "2048quality", format: "2", pbr: "1" })) form.set(key, value);
      // Never retry POST: a timeout may follow a successful paid submission.
      const data = await checked("/submit-task", { method: "POST", headers: { Authorization: `Bearer ${bearer}` }, body: form });
      if (typeof data.task_id !== "string" || !data.task_id || data.task_id.length > 256) throw new GenerationError(502, "UPSTREAM_UNCERTAIN", "Hi3D did not return a task ID. Check task records; do not resubmit.");
      return data.task_id;
    },
    async query(taskId: string) {
      const bearer = await token();
      const data = await checked(`/query-task?task_id=${encodeURIComponent(taskId)}`, { headers: { Authorization: `Bearer ${bearer}` } });
      if (!["created", "queueing", "processing", "success", "failed"].includes(String(data.state))) throw new GenerationError(502, "UPSTREAM_INVALID", "Hi3D returned an unknown task state.");
      let modelUrl: string | undefined;
      if (data.state === "success") {
        try {
          const url = new URL(String(data.url));
          if (url.protocol !== "https:" || url.username || url.password) throw new Error("Invalid result");
          modelUrl = url.href;
        } catch { throw new GenerationError(502, "MODEL_URL", "The model link is unavailable. Refresh the result for this same task."); }
      }
      return { state: data.state as "created" | "queueing" | "processing" | "success" | "failed", modelUrl };
    },
  };
}
