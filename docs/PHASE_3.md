# Phase 3 — image-to-3D workflow

## Run without credits

```sh
npm ci
npm run dev
```

No credentials are needed. `/create` defaults to **Mock Mode**. Select a PNG, JPEG or WebP image up to 3 MB/16 megapixels, inspect its preview, replace it if needed, and select **Run mock generation**. The upload is genuinely transferred to and validated by the app server. The queued/generating/completed task sequence is a labelled demonstration returning the existing licensed Sheen Chair. It is not a model generated from the image. No Hi3D or Blob requests occur in this mode.

Open the completed result in `/preview?task=...`. It uses the existing viewer and AR entry point. Bare `/preview` still shows the original sample. Space Fit and Compare remain placeholders.

## Server configuration

Copy `.env.example` to `.env.local` for local configuration. Configure the equivalent server environment variables in Vercel, then redeploy when changing them. Never use NEXT_PUBLIC_ prefixes or commit credentials.

| Variable | Purpose |
| --- | --- |
| `HI3D_MOCK_MODE` | Missing, `true`, or any value except exact `false` locks live submission. Mock is always selectable. |
| `HI3D_ACCESS_KEY` | Hi3D Access Key used only on the server. |
| `HI3D_SECRET_KEY` | Hi3D Secret Key used only on the server, also signs read-only task capabilities. |
| `OBJEX_LIVE_ACCESS_TOKEN` | Extra server-side operator gate. Use a cryptographically random secret at least 32 characters long. The operator enters it only when deliberately using Live Mode; it is never embedded in the client bundle or persisted. |
| `BLOB_READ_WRITE_TOKEN` | Extra server credential for a **private** Vercel Blob store. Required for durable duplicate-submission guards across function instances. |

Keep `HI3D_MOCK_MODE=true` with the current zero balance. No store needs to be provisioned for Mock Mode. This implementation does not provision services, configure Vercel secrets or submit a live task.

Live is available only when all gates are configured. It additionally requires the operator token on the POST request and a same-origin browser submission. The browser presents an explicit paid-action acknowledgement. This is an operator-controlled hackathon gate, not multi-user authentication. Keep the token private and rotate it if shared accidentally. Blob operations may incur storage-provider usage; none are performed in Mock Mode or automated tests.

## Official API contract

Verified against [Hi3D Quickstart](https://docs.hi3d.ai/en/api/getting-started/quickstart), [Get token](https://docs.hi3d.ai/en/api/api-reference/list/get-token), [Image to 3D](https://docs.hi3d.ai/en/api/api-reference/list/create-task), [Query task](https://docs.hi3d.ai/en/api/api-reference/list/query-task), [Async tasks and results](https://docs.hi3d.ai/en/api/api-reference/process), and [Error handling](https://docs.hi3d.ai/en/api/api-reference/errors).

- Base is `https://api.hitem3d.ai/open-api/v1` (the documented Hi3D endpoint despite its Hitem3D hostname).
- `POST /auth/token`: Basic base64 of Access Key and Secret Key, JSON content type; read `data.accessToken`.
- `POST /submit-task`: Bearer token, multipart `images`, `request_type=3`, `model=hi3dv3.0`, `resolution=2048quality`, `format=2` (GLB), `pbr=1`. Let fetch generate the multipart boundary. The configuration is fixed server-side; users cannot inject provider parameters.
- `GET /query-task?task_id=...`: Bearer token. `created`/`queueing` map to Queued; `processing` to Generating; `success` to Completed; `failed` to Failed. Uploading describes the app upload/submission phase. No fabricated percentage is shown.
- Both HTTP status and JSON `code=200` must succeed. Insufficient balance (`30010000`), authentication, rate limiting, unreadable replies and uncertain timeouts have explicit safe errors. Raw provider bodies are never sent to the browser.
- The browser polls after submission (5 seconds live, 1 second mock). Transient query errors pause polling with **Resume status check**; a 10-minute client wait also pauses without submitting again. Returning to Create restores the active task in the same tab using sessionStorage. Clearing a local task does not cancel a Hi3D task.

Hi3D supports larger uploads, but the app deliberately uses a 3 MB limit to stay below Vercel Function request limits. Both client decoding and server MIME/byte decoding/pixel validation run. Animated images are rejected on the server. Images are not saved to Blob, logs or browser storage. Mock upload bytes exist only during validation; Live forwards them to Hi3D, whose retention policy is separate.

## Duplicate and uncertain submissions

An image-content hash plus the fixed generation settings identifies a Live submission. The server uses private Vercel Blob `put` with `addRandomSuffix:false` and `allowOverwrite:false` to create an immutable lock **before** Hi3D submission. This is durable; it does not rely on a process-local cache. See [Vercel Blob overwrite prevention](https://vercel.com/docs/vercel-blob#overwriting-blobs).

A duplicate returns the saved original task when available; otherwise it returns a conflict and makes no paid call. Task metadata is read with CDN cache bypass. The image itself is never stored. Locks do not automatically expire or disappear after failures. An authorised operator can still submit different images; this is deduplication, not a global credit budget.

A timeout, crash, lost response or failure to save the accepted task record leaves the lock intact. There is no automatic POST retry and no claim of provider-side exactly-once execution. If locked without a saved task, inspect Hi3D Console task records and the private lock metadata before deciding what to do. Never delete a lock merely to retry an uncertain submission. Correcting credentials or a confirmed rejected task may require manual reconciliation; this conservative policy prevents accidental double charges.

## Result links and AR

Task handles are HMAC-signed, task-scoped, read-only capabilities valid for 72 hours. They contain a task ID, mode and timestamp, not API credentials. Treat a live result page link as private. Secret-key rotation invalidates old live handles; recover the original task via the operator rather than starting another generation.

Hi3D result URLs expire after one hour. Preview queries the original task when opened and conservatively refreshes after 55 minutes. **Refresh model link** also queries that task after an expired/failed download. It never submits a generation. Complete signed URLs and query strings are preserved; remote URLs do not receive the local sample retry cache-busting parameter. Returned HTTPS GLB URLs are passed directly to model-viewer so native AR can download them without app credentials. No generic URL proxy or arbitrary server-side URL fetching is exposed.

Live GLB hosting must support browser CORS and the target AR viewer. Material compatibility, live GLB downloads, signed URL renewal and iOS/Android AR with actual generated models require later testing with authorised credits. The user reports the existing deployed Phase 2 sample viewer and AR passed physical iPhone testing; that does not establish Live Hi3D results have passed the same test.

## Checks

`npm test` uses local provider fixtures and an in-memory test double for the submission-store interface; it never contacts Hi3D or Vercel Blob. It covers the official authentication/multipart/query contract, zero-network mock path, input validation, mode/access rejection, handle tampering/expiry, signed URL renewal and concurrent/uncertain duplicate protection. These tests do not claim the real external services were exercised.

Run `npm run lint`, `npm run typecheck`, `npm run build`, then check image selection/replacement, a full mock task, result viewer/AR availability, reload recovery, failure messaging and the remaining routes. Do not enable Live or send a live generation just to verify this phase.

## Recorded verification

- Nine unit/contract/security tests pass with no Hi3D or Blob network calls.
- Lint, TypeScript checks and the production build pass.
- Production Chromium checks pass: default Mock selection, locked Live selection, invalid-file rejection, real PNG/JPEG preview and replacement, one POST per action, queued/generating/completed states, reload recovery without another POST, and the real sample GLB loaded through the task result page.
- Result layout has no horizontal overflow at 360, 390, 768 and 1440px. Other app routes return HTTP 200. Successful browser flow has no page errors.
- A direct Live submission is rejected while the server is in Mock Mode. No actual Hi3D authentication, submission, query, download or Blob operation was performed during verification.
