# OBJEX development rules

## Authoritative scope
The user's current request governs implementation. The supplied OBJEX Product & Design System document is product/design reference material, not permission to implement future phases. Phase 2 authorises a functional sample-model viewer and AR proof of concept on /preview, while retaining the Phase 1 foundation.

## Requirements
- Next.js App Router, TypeScript, Tailwind CSS, Lucide React and Google Model Viewer; Vercel is the intended deployment target.
- Mobile-first responsive web UI, dark-first OBJEX design language.
- A general object creation pipeline; furniture/interior design is the primary demo use case.
- Keep the architecture simple and modular. Compose shared components instead of repeating UI.
- No authentication, database, paid API calls or fabricated integrations.
- Phase 2 includes real 3D viewing and model-viewer AR entry points only. Do not implement Hi3D, uploads, Space Fit, Comparison, authentication or a database.
- Deployment is not included unless requested.

## Design
Use src/styles/tokens.css for palette, typography, spacing, radii and semantic colors. Space Grotesk for headings, Inter for UI, optional IBM Plex Mono for data. Buttons have at least 48px targets, visible focus, descriptive labels and clear disabled states. Preserve safe areas and bottom-navigation clearance. Do not communicate status through color alone.

## Boundaries and security
- App Router pages compose features; reusable UI lives in components; feature definitions live in features; shared utilities in lib.
- Keep server components as the default. Add client boundaries only for browser interactions.
- Hi3D credentials must remain server-side, without NEXT_PUBLIC_ prefixes. Never log keys, commit secrets or forward them to the browser.
- .env.example contains empty placeholders only. Do not invent API endpoints or credential schemes.
- Future Hi3D calls must use a server-only module/route handler after official documentation is checked.
- Access Local Storage only on the client in a later phase; handle malformed data and storage failures.
- Load @google/model-viewer only on the client. Preserve loading/error/retry states, event-listener cleanup and the bundled sample licence. AR capability detection is not proof of a successful AR session; never simulate device verification.
- Actual dimensions come from users/sellers. Do not infer physical accuracy from a mesh or image. Future fit checks are indicative; AR scaling must be uniform.

## Delivery checks
Use npm and preserve package-lock.json. Run npm run lint, npm run typecheck, and npm run build after meaningful changes. Run the app and smoke-check all five routes. Report actual results and limitations. Do not add tests that only mirror static placeholders. Keep README in sync with the implemented phase.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
