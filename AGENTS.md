# OBJEX development rules

## Authoritative scope
The user's current request governs implementation. The supplied OBJEX Product & Design System document is product/design reference material, not permission to implement future phases. Phase 3 authorises image upload, a default mock generation workflow and a server-only Hi3D integration connected to the existing viewer. Preserve Phases 1 and 2.

## Requirements
- Next.js App Router, TypeScript, Tailwind CSS, Lucide React and Google Model Viewer; Vercel is the intended deployment target.
- Mobile-first responsive web UI, dark-first OBJEX design language.
- A general object creation pipeline; furniture/interior design is the primary demo use case.
- Keep the architecture simple and modular. Compose shared components instead of repeating UI.
- No account system or database. A server-only operator token and private Blob submission guards protect future paid requests. Never fabricate integrations.
- Phase 3: upload/validation, mock/live Hi3D task submission and polling, GLB link refresh, viewer/AR connection. No Space Fit, Comparison or other features.
- Do not make live Hi3D generation requests or consume credits during development. Mock is the default; live must fail closed without every server gate.
- GLB import uses the single GlbUpload component from Joeye, reusing ModelViewer. Validate self-contained GLB data; never substitute a sample for an imported file. Optimise textures only, preserving geometry and proportions; keep the original as a fallback.
- Local file AR uses WebXR/Quick Look; never pass a blob URL to native Scene Viewer.
- Repository Git identity: Joan Yee <joanyee2003@gmail.com> for future commits.
- Deployment is not included unless requested.

## Design
Use src/styles/tokens.css for palette, typography, spacing, radii and semantic colors. Space Grotesk for headings, Inter for UI, optional IBM Plex Mono for data. Buttons have at least 48px targets, visible focus, descriptive labels and clear disabled states. Preserve safe areas and bottom-navigation clearance. Do not communicate status through color alone.

## Boundaries and security
- App Router pages compose features; reusable UI lives in components; feature definitions live in features; shared utilities in lib.
- Keep server components as the default. Add client boundaries only for browser interactions.
- Hi3D credentials must remain server-side, without NEXT_PUBLIC_ prefixes. Never log keys, commit secrets or forward them to the browser.
- .env.example contains empty placeholders only. Do not invent API endpoints or credential schemes.
- Hi3D calls belong in src/lib/generation behind the Node route handler; follow docs.hi3d.ai. Basic token exchange, Bearer task calls. Check HTTP and business codes; do not log provider bodies or credentials.
- Never automatically retry paid POSTs. Reserve an immutable private Blob lock before submission. Retain locks after uncertain failures; recover the original task manually. Do not use in-memory deduplication as a paid-generation safeguard.
- Only non-secret task capabilities may be saved in sessionStorage. Handle unavailable/malformed storage. Never store images, operator tokens or API credentials there.
- Load @google/model-viewer only on the client. Preserve loading/error/retry states, event-listener cleanup and the bundled sample licence. AR capability detection is not proof of a successful AR session; never simulate device verification.
- Actual dimensions come from users/sellers. Do not infer physical accuracy from a mesh or image. Future fit checks are indicative; AR scaling must be uniform.

## Delivery checks
Use npm and preserve package-lock.json. Run npm test, npm run lint, npm run typecheck, and npm run build after meaningful changes. Test provider contracts using injected fixtures, with no real Hi3D or Blob calls. Run the app and smoke-check all five routes. Report actual results and limitations. Do not add tests that only mirror static placeholders. Keep README in sync with the implemented phase.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
