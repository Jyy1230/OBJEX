# OBJEX

Imagine. Generate. Experience.

AI-powered 3D creation and AR visualisation, designed as a mobile-first web app for a 48-hour hackathon. Furniture and interior design are the primary competition use case; the planned creation pipeline also supports other object categories.

## Phase 2: functional sample viewer and AR proof of concept

The Phase 1 foundation uses Next.js App Router, strict TypeScript, Tailwind CSS, Lucide icons, locally bundled fonts and reusable OBJEX design tokens. Phase 2 adds a client-only, reusable `ModelViewer` component with a real bundled furniture GLB and genuine model-viewer AR entry points. No API keys or paid services are used.

| Screen | Route | Current behavior |
| --- | --- | --- |
| Home | `/` | Brand introduction and navigation |
| Create | `/create` | Upload/generation placeholder |
| 3D Preview | `/preview` | Sample chair, rotation/zoom, reset, auto-rotation, model dimensions and AR launch on supported devices |
| Space Fit | `/space-fit` | Placeholder only |
| Compare | `/compare` | Placeholder only |

The home cube remains a labelled static illustration. The Preview chair is a licensed sample, not an OBJEX/Hi3D generation.

## Run locally

Use Node.js 22+ and npm. The project was scaffolded with create-next-app; exact dependency versions are recorded in package-lock.json.

```sh
cd /workspace/objex
npm ci
npm run dev -- --hostname 0.0.0.0
```

On your own machine, use your checkout path in place of `/workspace/objex`, then open `http://localhost:3000`. Cloud runs require the environment's authenticated HTTP preview link. No environment variables or API keys are needed. Open `/preview` for the sample viewer.

```sh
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
    create/               Create placeholder
    preview/              3D Preview placeholder
    space-fit/            Space Fit placeholder
    compare/              Compare placeholder
  components/
    three/                Reusable client-only model-viewer lifecycle and controls
    layout/               Shared app shell and active-route navigation
    ui/                   Buttons and static empty stage
  config/                 Navigation definitions
  features/preview/       Sample viewer page composition
  features/workspace/     Remaining placeholder content and composition
  lib/                    Shared utility and future integration guidance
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

## Credentials and future integration

`.env.example` reserves an empty `HI3D_API_KEY` variable. Only when the next phase is authorised, copy it to `.env.local` and verify the actual credential names, authentication scheme, endpoints and task lifecycle against official Hi3D documentation. This is an app configuration placeholder, not a verified API contract.

Never prefix secrets with `NEXT_PUBLIC_`, commit `.env.local`, log credentials, or send keys to client components. Future Hi3D calls belong in a server-only module behind an App Router route handler. No API route or Hi3D/paid API calls are implemented.

## Development rules and limits

Read AGENTS.md before making changes. Prioritise a functional 48-hour MVP with small, modular features. No authentication or database. Local Storage is the intended later persistence layer; nothing is persisted yet.

Upload, Hi3D generation/polling/retry, product dimension inputs, fit calculations, comparison, Local Storage persistence and downloads remain outside Phase 2. No authentication or database is implemented.

For GitHub/Vercel setup, see [deployment instructions](docs/DEPLOYMENT.md). Import the repository root (`./`), select the Next.js preset and run `npm run build`. No Vercel deployment is performed as part of repository preparation.

## Viewer and sample asset

`src/components/three/model-viewer.tsx` dynamically imports model-viewer inside a client effect, registers listeners before setting the source, and cleans up the element/listeners/timers on unmount. Source changes and Retry create fresh viewer sessions. Retry adds an `objex-retry` query parameter to bypass cached failed GLTF loads; sources must permit that parameter (the bundled local asset does). Loading times out after 60 seconds with a retry action; failed model imports/fetches or rendering errors get a visible error. The controls stay disabled until load succeeds.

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

`npm run lint`, `npm run typecheck` and `npm run build` are required checks. Browser results for Phase 2 are recorded in `docs/AR_TESTING.md`. Physical Android/iOS AR is not verified by desktop testing or mobile viewport emulation. No AR results are simulated.

Tooling follow-up inherited from Phase 1: ESLint 9 matches the peer ranges of Next.js’s bundled lint plugins, but npm marks that major as unsupported. Upgrade alongside compatible plugins in a future maintenance pass.
