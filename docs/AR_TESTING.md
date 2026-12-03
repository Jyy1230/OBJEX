# Phase 2: viewer and AR testing

## Run

```sh
npm ci
npm run dev -- --hostname 0.0.0.0
```

Open `/preview`. Localhost works for desktop 3D checks. Physical phones need an HTTPS URL; plain HTTP over a LAN IP does not provide the secure context required for WebXR. Use a trusted HTTPS preview or a later Vercel deployment. Open the actual page directly rather than embedding it; if embedded, WebXR also needs an iframe policy allowing `xr-spatial-tracking`.

Cloud's owner-authenticated preview may work for in-browser WebXR, but Android Scene Viewer downloads assets outside the browser and may not inherit preview authentication. If native download fails, test from a device-accessible HTTPS host where the GLB is downloadable without a browser session. No public deployment is performed in this phase.

## Desktop and responsive checks

1. Wait for the real Sheen Chair to render; confirm the loading message disappears.
2. Drag and use arrow keys to rotate, scroll/pinch and use Zoom in/out. Toggle auto-rotation; Reset view stops it and restores the initial view.
3. Confirm width, depth and height appear in centimetres, labelled as model bounding-box dimensions. They are not actual physical product measurements.
4. On a desktop without AR support, View in AR is disabled and the fallback explains how to try a supported phone. The 3D viewer stays usable.
5. Block the GLB request in browser devtools, reload and check the visible error. Unblock it and Retry loading model. Also check a slow network for the loading state.
6. Check `/`, `/create`, `/space-fit` and `/compare` still load; the unfinished features remain disabled.

## Android — physical device required

1. Use a compatible ARCore-capable Android phone with current Chrome, Google Play Services for AR and an available Scene Viewer handler. Open the HTTPS `/preview` page directly.
2. Wait for the chair and AR support detection. Tap View in AR and grant camera permission when requested.
3. The configured order tries WebXR first, then Scene Viewer if WebXR is unavailable. A device that supports WebXR will normally exercise that path. To independently validate Scene Viewer, use a test browser/device without immersive WebXR but with the native handler; do not force success through emulated capability values.
4. Scan a well-lit, textured horizontal surface. Place the chair, move it, rotate it and pinch to scale. Verify the chair keeps its proportions.
5. Exit AR. Verify the 3D controls still work and the geometry dimensions did not change.
6. Test denied camera permission and an unsupported device; the app must retain 3D and show a useful error/fallback. Confirm native asset downloads work on the selected host.

## iOS — physical device required

1. Open the HTTPS `/preview` page in Safari on a supported iPhone/iPad. Wait for the chair to load, then tap View in AR.
2. Model-viewer generates USDZ on demand and opens Quick Look; allow time for conversion. Confirm the chair’s materials and orientation are usable. GLB sheen materials may differ after conversion.
3. Choose the AR view if Quick Look offers Object/AR modes. Find a surface, place, move, rotate and pinch to scale the chair; confirm uniform proportions.
4. Close Quick Look and confirm the 3D page remains usable. Test reopening, device rotation and denied permissions/unavailable AR.

## What remains unverified without devices

Actual WebXR camera/hit testing and tracking, Android Scene Viewer launch/download, Quick Look USDZ conversion/rendering, surface detection, movement/rotation/scaling gestures, permission denial flows, return navigation and thermal/performance behavior. Native viewer gestures and overlays belong to the device viewer; the web app does not claim custom controls in those native sessions.

Reference: [model-viewer AR examples](https://modelviewer.dev/examples/augmentedreality/) and [API documentation](https://modelviewer.dev/docs/).

## Recorded implementation checks

Verified against the production build in Cloud Chromium with software WebGL:

- `npm run lint`, `npm run typecheck`, `npm run build`: pass.
- Real bundled GLB renders; binary header/length are valid and textures/buffers have no external resource URLs.
- Bounding box: width 82.7 cm, depth 57.0 cm, height 68.6 cm (rounded geometry dimensions).
- Drag rotation, zoom in/out, auto-rotation toggle and camera/turntable reset: pass.
- Correct dimension-axis mapping; unsupported desktop AR action disabled with a clear 3D fallback.
- 360, 390, 768 and 1440px layouts: no horizontal overflow; mobile and desktop screenshots inspected.
- A blocked GLB request produces a visible error. Unblocking and Retry loads the real model successfully. Retry changes a query parameter to avoid model-viewer’s cached failed/empty GLTF entry.
- Other routes return HTTP 200. No browser page errors in the successful viewer flow.

No physical-device AR result is claimed. Software rendering and viewport checks do not validate camera access, AR tracking, native viewers or phone performance.
