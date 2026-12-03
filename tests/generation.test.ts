import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { POST, GET } from "../src/app/api/generation/route";
import { createHi3dClient } from "../src/lib/generation/hi3d";
import { makeHandle, readHandle } from "../src/lib/generation/handles";
import { authorizeLive } from "../src/lib/generation/access";
import { validateImage, readUpload } from "../src/lib/generation/validation";
import { submitOnce, type SubmissionStore } from "../src/lib/generation/submission";
import { SAMPLE_MODEL } from "../src/lib/generation/types";

const requestId = "12345678-1234-1234-1234-123456789abc";
async function image() {
  const bytes = await sharp({ create: { width: 16, height: 16, channels: 3, background: "#7560d9" } }).png().toBuffer();
  return new File([bytes], "reference.png", { type: "image/png" });
}
function upload(file: File, mode = "mock", origin = "https://objex.test") {
  const form = new FormData(); form.set("image", file);
  return new Request("https://objex.test/api/generation", { method: "POST", headers: { origin, "x-objex-mode": mode, "idempotency-key": requestId }, body: form });
}
function resultRequest(handle: string) { return new Request("https://objex.test/api/generation?task=" + encodeURIComponent(handle)); }

test("mock default validates image and completes without ANY network request", async () => {
  const previous = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("NETWORK MUST NOT BE USED"); };
  try {
    delete process.env.HI3D_MOCK_MODE;
    const response = await POST(upload(await image()));
    assert.equal(response.status, 202);
    const task = await response.json();
    assert.equal(task.mode, "mock"); assert.equal(task.state, "queued");
    for (const [age, state] of [[0, "queued"], [2500, "generating"], [6000, "completed"]] as const) {
      const handle = makeHandle({ mode: "mock", id: requestId, createdAt: Date.now() - age });
      const queried = await GET(resultRequest(handle));
      assert.equal(queried.status, 200);
      const data = await queried.json(); assert.equal(data.state, state);
      if (state === "completed") { assert.equal(data.modelUrl, SAMPLE_MODEL); assert.match(data.message, /not a model generated/); }
    }
  } finally { globalThis.fetch = previous; }
});

test("invalid, oversized, MIME-spoofed and excessive-pixel images are rejected", async () => {
  await assert.rejects(validateImage(new File([], "empty.png", { type: "image/png" })));
  await assert.rejects(validateImage(new File([new Uint8Array(3 * 1024 * 1024 + 1)], "large.png", { type: "image/png" })));
  await assert.rejects(validateImage(new File(["not an image"], "fake.png", { type: "image/png" })));
  const png = await image();
  await assert.rejects(validateImage(new File([await png.arrayBuffer()], "wrong.jpg", { type: "image/jpeg" })));
  const tooManyPixels = await sharp({ create: { width: 4100, height: 4100, channels: 3, background: "#000" } }).png().toBuffer();
  await assert.rejects(validateImage(new File([tooManyPixels], "huge.png", { type: "image/png" })));
  const response = await POST(upload(new File(["bad"], "bad.png", { type: "image/png" })));
  assert.equal(response.status, 400);
});

test("upload stream limit and same-origin protection reject hostile requests", async () => {
  const request = new Request("https://objex.test/api/generation", { method: "POST", headers: { "content-type": "multipart/form-data; boundary=test", "content-length": "99999999" }, body: "test" });
  await assert.rejects(readUpload(request), { code: "UPLOAD_TOO_LARGE" });
  assert.equal((await POST(upload(await image(), "mock", "https://other.test"))).status, 403);
});

test("same-origin checks accept the external Host behind Next proxy normalization", async () => {
  const form = new FormData(); form.set("image", await image());
  const response = await POST(new Request("http://0.0.0.0:3000/api/generation", { method: "POST", headers: { host: "objex.test", "x-forwarded-proto": "https", origin: "https://objex.test", "x-objex-mode": "mock", "idempotency-key": requestId }, body: form }));
  assert.equal(response.status, 202);
});

test("Live Mode fails closed by default and rejects incorrect operator access", async () => {
  const keys = ["HI3D_MOCK_MODE", "HI3D_ACCESS_KEY", "HI3D_SECRET_KEY", "OBJEX_LIVE_ACCESS_TOKEN", "BLOB_READ_WRITE_TOKEN"];
  const saved = keys.map(key => process.env[key]);
  try {
    delete process.env.HI3D_MOCK_MODE;
    assert.equal((await POST(upload(await image(), "live"))).status, 403);
    process.env.HI3D_MOCK_MODE = "false";
    process.env.HI3D_ACCESS_KEY = "test-access-not-real";
    process.env.HI3D_SECRET_KEY = "test-secret-not-real";
    process.env.OBJEX_LIVE_ACCESS_TOKEN = "operator-test-only-".padEnd(40, "x");
    process.env.BLOB_READ_WRITE_TOKEN = "test-storage-not-real";
    assert.throws(() => authorizeLive("wrong"), { code: "ACCESS_DENIED" });
    assert.doesNotThrow(() => authorizeLive(process.env.OBJEX_LIVE_ACCESS_TOKEN!));
    assert.equal((await POST(upload(await image(), "live"))).status, 403);
  } finally { keys.forEach((key, i) => { if (saved[i] === undefined) delete process.env[key]; else process.env[key] = saved[i]; }); }
});

test("task capabilities reject tampering, expiration and cross-mode forgery", () => {
  const handle = makeHandle({ mode: "mock", id: requestId, createdAt: Date.now() });
  assert.equal(readHandle(handle).mode, "mock");
  const [body, signature] = handle.split(".");
  const claim = JSON.parse(Buffer.from(body, "base64url").toString()); claim.mode = "live";
  assert.throws(() => readHandle(Buffer.from(JSON.stringify(claim)).toString("base64url") + "." + signature));
  assert.throws(() => readHandle(handle + "tampered"));
  assert.throws(() => readHandle(makeHandle({ mode: "mock", id: requestId, createdAt: Date.now() - 73 * 3600000 })));
});

test("Hi3D contract: Basic exchange, Bearer multipart submission and refreshed full signed GLB URLs", async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  let version = 0;
  const fakeFetch: typeof fetch = async (input, init) => {
    const url = String(input); calls.push({ url, init: init! });
    let data: object;
    if (url.endsWith("/auth/token")) { assert.equal(new Headers(init?.headers).get("Authorization"), "Basic " + Buffer.from("test-ak:test-sk").toString("base64")); data = { accessToken: "fixture-bearer" }; }
    else {
      assert.equal(new Headers(init?.headers).get("Authorization"), "Bearer fixture-bearer");
      if (url.endsWith("/submit-task")) {
        const form = init?.body as FormData;
        assert.equal(form.get("format"), "2"); assert.equal(form.get("model"), "hi3dv3.0"); assert.equal(form.get("request_type"), "3"); assert.ok(form.get("images") instanceof File);
        assert.equal(new Headers(init?.headers).has("Content-Type"), false);
        data = { task_id: "fixture-task" };
      } else { assert.match(url, /query-task\?task_id=fixture-task$/); data = { state: "success", url: `https://example.test/model.glb?signature=fixture-${++version}&expires=123` }; }
    }
    return Response.json({ code: 200, data });
  };
  const client = createHi3dClient({ accessKey: "test-ak", secretKey: "test-sk" }, fakeFetch);
  assert.equal(await client.submit(await image()), "fixture-task");
  const original = await client.query("fixture-task"); const refreshed = await client.query("fixture-task");
  assert.equal(original.modelUrl, "https://example.test/model.glb?signature=fixture-1&expires=123");
  assert.notEqual(original.modelUrl, refreshed.modelUrl);
  assert.equal(calls.filter(call => call.url.endsWith("/submit-task")).length, 1);
});

test("Hi3D errors: insufficient credit, malformed response, failed state and unknown POST outcome are not retried", async () => {
  const creds = { accessKey: "test-ak", secretKey: "test-sk" };
  const credits = createHi3dClient(creds, async () => Response.json({ code: 30010000, msg: "private provider text" }));
  await assert.rejects(credits.submit(await image()), { code: "INSUFFICIENT_CREDITS" });
  const malformed = createHi3dClient(creds, async () => new Response("bad json"));
  await assert.rejects(malformed.query("fixture"), { code: "UPSTREAM_INVALID" });
  let posts = 0;
  const uncertain = createHi3dClient(creds, async input => {
    if (String(input).endsWith("/auth/token")) return Response.json({ code: 200, data: { accessToken: "fixture" } });
    posts++; throw new Error("Network timeout");
  });
  await assert.rejects(uncertain.submit(await image()), { code: "UPSTREAM_UNCERTAIN" }); assert.equal(posts, 1);
  const failed = createHi3dClient(creds, async input => Response.json({ code: 200, data: String(input).endsWith("/auth/token") ? { accessToken: "fixture" } : { state: "failed" } }));
  assert.equal((await failed.query("fixture")).state, "failed");
});

test("atomic submission guard allows one concurrent submission, reuses saved task, retains lock on uncertain outcome", async () => {
  const locks = new Set<string>(); const results = new Map<string, { id: string; createdAt: number }>();
  const store: SubmissionStore = { async reserve(key) { if (locks.has(key)) return false; locks.add(key); return true; }, async result(key) { return results.get(key) ?? null; }, async complete(key, task) { results.set(key, task); } };
  let finish!: (id: string) => void; let calls = 0;
  const first = submitOnce(store, "same-image", requestId, () => { calls++; return new Promise<string>(resolve => { finish = resolve; }); });
  await new Promise(resolve => setImmediate(resolve));
  await assert.rejects(submitOnce(store, "same-image", requestId, async () => { calls++; return "duplicate"; }), { code: "SUBMISSION_LOCKED" });
  finish("original-task"); const original = await first;
  assert.deepEqual(await submitOnce(store, "same-image", "different-id", async () => "duplicate"), original); assert.equal(calls, 1);
  await assert.rejects(submitOnce(store, "uncertain", requestId, async () => { throw new Error("timeout"); }));
  await assert.rejects(submitOnce(store, "uncertain", requestId, async () => "do-not-submit"), { code: "SUBMISSION_LOCKED" });
});
