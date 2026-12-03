# GitHub and Vercel deployment

This repository contains the OBJEX app directly at its root. It includes Phases 1–3: validated image upload, default Mock Mode, gated server-only Hi3D integration and the existing viewer/AR. Account authentication, databases, Space Fit and Comparison are not implemented.

## GitHub

Use a **private** GitHub repository. Commit source, package-lock.json, the empty .env.example, documentation and licensed sample assets. Do not commit node_modules, .next, .vercel or real environment files; .gitignore excludes them.

For a new empty private repository, if an origin has not already been configured:

```sh
git remote add origin https://github.com/YOUR_ACCOUNT/objex.git
git push -u origin main
```

If origin exists, inspect `git remote -v` before changing it. Do not force-push or overwrite an existing repository. Authenticate through GitHub CLI or the configured Git credential helper; never put access tokens in remote URLs or committed files.

## Vercel

1. Import the private OBJEX GitHub repository into Vercel and allow the Vercel GitHub integration access to it.
2. Framework preset: **Next.js**.
3. Root directory: **repository root (`./`)**, because package.json is at the top level. The Cloud source directory `/workspace/objex` does not mean an `objex` subdirectory exists inside the repository.
4. Node.js: **24.x**, matching the runtime used to verify the app. The package declares Node.js 22 or later.
5. Install command: `npm ci`. Build command: `npm run build`. Leave the output directory at the Next.js default; do not override it with a static-export directory.
6. Default Mock Mode and the sample viewer need no secrets. Keep `HI3D_MOCK_MODE=true` while credits are zero. Before enabling Live, follow PHASE_3.md to configure the server-only Hi3D credentials, operator gate and private Blob guard; never use NEXT_PUBLIC_ for secrets.
7. Deploy, then open `/` and `/preview` on the generated HTTPS URL. Confirm the chair renders, zoom/rotation/reset work, and model dimensions appear. The other routes remain navigable placeholders.

The development-only allowedDevOrigins entry for Cloud does not restrict production Vercel origins. No Vercel-specific config file is needed for the current standard Next.js app.

## AR after deployment

Use the HTTPS Vercel URL directly in Android Chrome or iOS Safari. Android Scene Viewer needs to download the GLB outside the browser session: Vercel Deployment Protection may block that request. Check the deployment's access settings when testing native AR; a private GitHub repository and website access are separate settings. Do not claim AR success until tested on physical devices. See AR_TESTING.md for the device checklist.

## Verification

```sh
npm ci
npm run lint
npm run typecheck
npm run build
```

GitHub push and Vercel deployment are separate steps. Preparing this repository does not by itself publish a website.
