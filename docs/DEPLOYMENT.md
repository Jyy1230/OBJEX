# RUANG deployment

Current verified identity: https://github.com/Jyy1230/RUANG and the existing Vercel project **ruang**, production https://ruang-homecare.vercel.app. Renaming was completed externally before the Phase 4.1 push; the earlier Phase 4 manual instructions document the prior access limitation.

Use the existing GitHub repository and Vercel project; preserve visibility, collaborators, branches, environment variables and deployment history. Current rename limitations and exact manual steps are documented in [Phase 4](PHASE_4.md). Do not create duplicates or merge the review branch into main before approval.

The application is at the repository root. Use the Next.js framework preset, Node 24.x (22+ supported), `npm ci`, `npm run build`, and default Next.js output settings. Keep `HI3D_MOCK_MODE=true` for all deployment scopes. Never commit real environment files, keys, node_modules, .next or .vercel; the existing .gitignore excludes them.

Push `feature/ruang-rebrand` to trigger the existing project's Preview Deployment. Review Home, Equipment, My Plan and contextual import/fit/comparison screens. Generation regression tools are at `/tools/generation` outside primary navigation, with live controls disabled. Production remains on main until reviewed.

The development-only allowedDevOrigins entry does not restrict production Vercel domains. A private GitHub repository and Vercel website access are separate settings. Deployment Protection can block external native AR viewers from downloading assets; check actual project access settings. Do not disable protection without considering who should access the preview.

Use the deployed HTTPS URL in Android Chrome or iOS Safari. Physical-device testing is required to verify AR rendering; desktop USDZ export and detection do not prove it. See [AR testing](AR_TESTING.md) and [imported Quick Look](IMPORTED_QUICK_LOOK.md).

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

GitHub push and successful Vercel deployment are separate results. Report both based on observed status.
