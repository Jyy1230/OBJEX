# OBJEX

Imagine. Generate. Experience.

AI-powered 3D creation and AR visualisation, designed as a mobile-first web app for a 48-hour hackathon. Furniture and interior design are the primary competition use case; the planned creation pipeline also supports other object categories.

## Phase 3 and GLB import

Phases 1 and 2 provide the mobile-first Next.js App Router/TypeScript/Tailwind foundation, OBJEX design tokens, and a functional model-viewer with AR. Phase 3 adds validated image upload, image preview/replacement, task submission/polling, and completed results in the same viewer.

**Mock Mode is the default and uses no API credits.** It returns a clearly labelled licensed sample chair, not a model generated from the uploaded image. Live Mode is integrated against official Hi3D documentation but stays locked without explicit server configuration and operator access. No live generation was submitted during implementation.

| Screen | Route | Current behavior |
| --- | --- | --- |
| Home | `/` | Brand introduction and navigation |
| Create | `/create` | Image selection/preview/replacement, mock/live tasks, and local GLB import |
| 3D Preview | `/preview` | Original sample viewer; `/preview?task=...` loads the task result with the same controls and AR |
| Space Fit | `/space-fit` | Placeholder only |
| Compare | `/compare` | Placeholder only |

Import externally generated GLBs on Create using **Import 3D Model**, including local Files on iPhone and drag-and-drop on desktop. The actual file is validated and rendered in the existing viewer; optional texture downscaling helps mobile memory use. See [GLB import and device testing](docs/GLB_IMPORT.md) and the [imported Quick Look investigation and retest checklist](docs/IMPORTED_QUICK_LOOK.md).

See [Phase 3 configuration, security and API details](docs/PHASE_3.md) for the complete workflow, safeguards and limitations.

## Run locally

Use Node.js 22+ and npm. The project was scaffolded with create-next-app; exact dependency versions are recorded in package-lock.json.

```sh
cd /workspace/objex
npm ci
npm run dev -- --hostname 0.0.0.0
```

On your own machine, use your checkout path in place of `/workspace/objex`, then open `http://localhost:3000`. Cloud runs require the environment's authenticated HTTP preview link. No environment variables or API keys are needed. Open `/create` for Mock Mode or `/preview` for the original sample viewer.

```sh
npm test
npm run lint
npm run typecheck
npm run build
npm start -- --hostname 0.0.0.0
```

`npm start` serves the production build after `npm run build`. Stop the dev server first if using the same port. In a restricted Cloud filesystem, npm's cache can be redirected with `npm_config_cache=/tmp/objex-npm-cache` before npm commands.

## Structure

```text
src/
  app/                    App Router pages, metadata and global styles
    create/               Image upload and generation workspace
    preview/              Sample/task result viewer
    space-fit/            Space Fit placeholder
    compare/              Compare placeholder
    api/generation/       Server-side submit/status route
  components/
    three/                Reusable client-only model-viewer lifecycle and controls
    layout/               Shared app shell and active-route navigation
    ui/                   Buttons and static empty stage
  config/                 Navigation definitions
  features/create/        Image upload and generation workflow
  features/preview/       Sample/generated viewer composition
  features/workspace/     Remaining placeholder content and composition
  lib/generation/         Server-only Hi3D, validation, access and task safeguards
  styles/tokens.css       Design-system source of truth
```

Keep route files small, use server components by default, and add client boundaries only where browser behavior is needed. Do not add service abstractions until an implemented feature needs them.

## Design system

Based on the supplied `OBJEX_Final_Product_and_Design_System.docx`, sections 05–07. The document is reference material; it does not expand the requested implementation scope.

- Palette: Obsidian `#17181C`, Graphite `#25262D`, Digital Lavender `#C5BCFF`, Cloud White `#F7F7FA`, Silver Mist `#A7A8B3`, Electric Iris `#7560D9`.
- Semantic colors: success `#42C992`, warning `#F1B75C`, error `#EE707B`.
- Locally bundled Space Grotesk headings, Inter UI and optional IBM Plex Mono data typography. No build-time Google Fonts request.
- Reusable CSS variables and Tailwind theme mappings cover color, typography, spacing, radii and control sizing. Dark mode is the implemented theme; Electric Iris is reserved for future light mode.
- 48px controls, 12px control radii, 20px cards, 20px mobile gutters, visible keyboard focus and safe-area-aware navigation.

## Credentials and generation safeguards

`.env.example` documents `HI3D_ACCESS_KEY`, `HI3D_SECRET_KEY` and `HI3D_MOCK_MODE=true`. No variables are needed to try Mock Mode. Keep Mock Mode enabled with the current zero-credit balance.

Live submission additionally requires a random `OBJEX_LIVE_ACCESS_TOKEN` and a private Vercel Blob store configured through `BLOB_READ_WRITE_TOKEN`. These protect paid requests and coordinate duplicates across serverless instances. No store is created or used by Mock Mode. Never prefix secrets with `NEXT_PUBLIC_`, commit real environment files or persist operator credentials in browser storage.

See [Phase 3 details](docs/PHASE_3.md) before enabling Live. No account system, database, Space Fit or Comparison is added. The code contains no API credentials and makes no paid request until an authorised operator explicitly enables and submits Live Mode.

For GitHub/Vercel setup, see [deployment instructions](docs/DEPLOYMENT.md). Import the repository root (`./`), select Next.js and use `npm run build`. The user reports the existing Vercel deployment and Phase 2 AR viewer passed physical iPhone testing. New Live Hi3D generation and generated-model AR still require separately authorised testing with available credits.

## Viewer and sample asset

`src/components/three/model-viewer.tsx` dynamically imports model-viewer inside a client effect, registers listeners before setting the source, and cleans up the element/listeners/timers on unmount. Source changes and Retry create fresh viewer sessions. Retry adds an `objex-retry` parameter only for same-origin assets. Remote signed URLs are preserved; task results can refresh their link by querying the original task. Loading times out after 60 seconds with a retry action; failed model imports/fetches or rendering errors get a visible error. The controls stay disabled until load succeeds.

- Drag/touch/arrow keys rotate; pinch/scroll and explicit buttons zoom.
- Auto-rotation starts off. Reset stops it and restores turntable, orbit, target and field of view.
- `getDimensions()` retrieves the model bounding box: X = width, Z = depth, Y = height. Metres are formatted as centimetres. These are geometry dimensions, not seller-confirmed physical dimensions, and do not change when the object is resized in AR.
- AR uses `ar-modes="webxr scene-viewer quick-look"`, `ar-placement="floor"`, and `ar-scale="auto"`. Model-viewer and the native viewers provide placement, movement, rotation and proportional scaling; no independent axis stretching is exposed.
- The AR button calls `activateAR()` directly from the user gesture. It requires a loaded model, secure context and `canActivateAR`. Detection can still be optimistic: camera permission, AR services, native handlers and actual launch must work on the phone. Failure messages preserve the 3D fallback.
- `ar-status` drives actual WebXR placement/session messages. Native Scene Viewer/Quick Look do not report the same session lifecycle to the page; a launch request is not displayed as successful placement.
- iOS uses model-viewer’s on-demand GLB-to-USDZ export because `ios-src` is omitted. There is no separately authored USDZ. Check conversion time and material appearance on a real iPhone.

Sample: **Sheen Chair**, © 2020 Wayfair, LLC; Eric Chadwick, CC0 1.0 Universal, from [Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/SheenChair). The original unmodified GLB (~4 MB), source notes and full CC0 legal text are bundled under `public/models/sheen-chair/`. The source explicitly says it does not represent a real product. It is not a measured furniture catalogue item.

See [AR testing instructions](docs/AR_TESTING.md) and [model-viewer documentation](https://modelviewer.dev/docs/).

## Verification and remaining limits

`npm test`, `npm run lint`, `npm run typecheck` and `npm run build` are required checks. Tests use fixture provider responses and do not contact Hi3D or Blob. Browser checks cover the Mock Mode workflow and the existing viewer. Physical mobile testing of live generated models is separate; no live AR results are simulated.

Tooling follow-up inherited from Phase 1: ESLint 9 matches the peer ranges of Next.js’s bundled lint plugins, but npm marks that major as unsupported. Upgrade alongside compatible plugins in a future maintenance pass.
