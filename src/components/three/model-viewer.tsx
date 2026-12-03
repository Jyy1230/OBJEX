"use client";

import { useEffect, useRef, useState } from "react";
import type { ModelViewerElement } from "@google/model-viewer";
import { Maximize, Pause, Play, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { importedPreviewScale, type ImportedScale } from "@/lib/ar/imported-scale";
import { isIOSQuickLookDevice, type PreparedUsdz, type ConversionViewer } from "@/lib/ar/imported-usdz";

type Props = { alt: string; sample?: boolean; onModelError?: () => void } & ({ src: string; file?: never } | { file: File; src?: never });
type Dimensions = { x: number; y: number; z: number };
const INITIAL_ORBIT = "30deg 75deg 105%";
const controlClass = "inline-flex min-h-12 items-center justify-center gap-2 rounded-control border border-border px-3 text-small disabled:cursor-not-allowed disabled:opacity-40 hover:enabled:bg-surface";

/** Client-only custom-element lifecycle. A new source or retry starts a clean session. */
export function ModelViewer(props: Props) {
  const [attempt, setAttempt] = useState(0);
  return <ViewerSession key={`${props.src ?? props.file?.name}:${attempt}`} {...props} retryToken={attempt} onRetry={() => setAttempt(value => value + 1)} />;
}

function ViewerSession({ src, file, alt, sample = true, onModelError, retryToken, onRetry }: Props & { retryToken: number; onRetry: () => void }) {
  const localFile = Boolean(file) || Boolean(src?.startsWith("blob:"));
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<ModelViewerElement | null>(null);
  const quickLookLink = useRef<HTMLAnchorElement>(null);
  const preparedQuickLook = useRef<PreparedUsdz | null>(null);
  const [iosPreparation, setIOSPreparation] = useState<"not-needed" | "preparing" | "ready" | "failed">("not-needed");
  const [iosNote, setIOSNote] = useState("");
  const [preparationAttempt, setPreparationAttempt] = useState(0);
  const errorCallback = useRef(onModelError);
  useEffect(() => { errorCallback.current = onModelError; }, [onModelError]);
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [dimensions, setDimensions] = useState<Dimensions | null>(null);
  const [arScale, setARScale] = useState<ImportedScale | null>(null);
  const [initialScale, setInitialScale] = useState(1);
  const originalDimensions = useRef<Dimensions | null>(null);
  const [autoRotate, setAutoRotate] = useState(false);
  const [arAvailable, setArAvailable] = useState(false);
  const [secure, setSecure] = useState(true);
  const [arMessage, setArMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let disposed = false;
    let element: ModelViewerElement | null = null;
    let objectUrl: string | undefined;
    const arPreparation = new AbortController();
    let prepared: PreparedUsdz | undefined;
    const nativeLink = quickLookLink.current;
    const fail = (event?: Event) => {
      if (disposed) return;
      setPhase("error");
      errorCallback.current?.();
      setDimensions(null);
      setArAvailable(false);
      const contextLost = (event as CustomEvent<{ type?: string }> | undefined)?.detail?.type === "webglcontextlost";
      setError(contextLost
        ? "Your device ran out of graphics memory showing this model. Reload the page and try a smaller or lower-resolution model."
        : "The 3D model could not be loaded. Check your connection and WebGL support, then retry.");
    };
    const updateAvailability = () => {
      if (!disposed) {
        setSecure(window.isSecureContext);
        setArAvailable(Boolean(window.isSecureContext && element?.loaded && element.canActivateAR));
      }
    };
    const loaded = () => {
      if (disposed || !element) return;
      clearTimeout(timeout);
      const size = element.getDimensions();
      if (!originalDimensions.current) {
        originalDimensions.current = { x: size.x, y: size.y, z: size.z };
        if ([size.x, size.y, size.z].every(value => Number.isFinite(value) && value >= 0)) setDimensions(originalDimensions.current);
        if (file) {
          try {
            const adjusted = importedPreviewScale(size);
            setARScale(adjusted);
            if (adjusted.factor !== initialScale) {
              // model-viewer 4.4 calls ARRenderer.onUpdateScene on a live scale
              // edit even outside AR. Recreate with scale set before src/load.
              setInitialScale(adjusted.factor);
              return;
            }
          } catch { fail(); return; }
        }
      }
      if (disposed) return;
      setPhase("ready");
      updateAvailability();
      if (file && isIOSQuickLookDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints)) {
        setIOSPreparation("preparing"); setIOSNote("");
        void import("@/lib/ar/imported-usdz").then(async ({ prepareImportedUsdz }) => {
          const asset = await prepareImportedUsdz(element! as unknown as ConversionViewer, file, arPreparation.signal);
          if (disposed) { asset.dispose(); return; }
          prepared = asset; preparedQuickLook.current = asset;
          const link = nativeLink;
          if (!link) { asset.dispose(); throw new Error("The Quick Look launch link is unavailable."); }
          link.href = asset.url;
          setIOSPreparation("ready");
          setIOSNote(asset.adaptedMaterials ? "iOS AR is prepared from your model. Unlit materials were adapted to PBR in the AR copy only; lighting may differ. Your web model is unchanged." : "iOS AR is prepared from your imported model.");
        }).catch(problem => {
          if (disposed || arPreparation.signal.aborted) return;
          setIOSPreparation("failed");
          setIOSNote(problem instanceof Error ? problem.message : "iOS AR preparation failed. Try another export; your model remains available in 3D.");
        });
      }
    };
    const statusChanged = (event: Event) => {
      const status = (event as CustomEvent<{ status: string }>).detail.status;
      const messages: Record<string, string> = {
        "session-started": "Move your phone slowly to find a horizontal surface, then place the object.",
        "object-placed": "Object placed. Use the viewer gestures to move, rotate and uniformly scale it.",
        "not-presenting": "AR session ended. You can continue exploring in 3D.",
        failed: "AR could not start. Check device support and camera permission, or continue in 3D.",
      };
      if (!disposed) setArMessage(messages[status] ?? "");
      updateAvailability();
    };
    const timeout = window.setTimeout(fail, 60000);
    const availabilityTimer = window.setInterval(updateAvailability, 1500);
    window.addEventListener("focus", updateAvailability);
    // No runtime import during SSR: model-viewer depends on browser APIs.
    void import("@google/model-viewer").then(() => {
      if (disposed || !host.current) return;
      element = document.createElement("model-viewer") as ModelViewerElement;
      viewer.current = element;
      const attributes: Record<string, string> = {
        alt, "camera-controls": "", "touch-action": "pan-y", loading: "eager",
        ar: "", "ar-modes": localFile ? "webxr quick-look" : "webxr scene-viewer quick-look", "ar-placement": "floor",
        "ar-scale": "auto", "camera-orbit": INITIAL_ORBIT, "camera-target": "auto auto auto",
        "field-of-view": "auto", "shadow-intensity": "1", "environment-image": "neutral",
      };
      if (file && initialScale !== 1) attributes.scale = `${initialScale} ${initialScale} ${initialScale}`;
      Object.entries(attributes).forEach(([name, value]) => element!.setAttribute(name, value));
      element.style.cssText = "display:block;width:100%;height:100%;background:var(--surface);--poster-color:var(--surface);";
      // Use the external, accessible AR action below rather than a second built-in button.
      const arSlot = document.createElement("span");
      arSlot.slot = "ar-button";
      arSlot.hidden = true;
      element.append(arSlot);
      const prompt = document.createElement("p");
      prompt.slot = "ar-prompt";
      prompt.className = "objex-ar-prompt";
      prompt.textContent = "Move your phone slowly to find a surface.";
      element.append(prompt);
      element.addEventListener("load", loaded);
      element.addEventListener("error", fail);
      element.addEventListener("ar-status", statusChanged);
      // model-viewer caches failed/empty GLTF loads too. Retry must use a fresh
      // request URL rather than reusing that cache entry.
      if (file) objectUrl = URL.createObjectURL(new Blob([file], { type: "model/gltf-binary" }));
      const modelUrl = new URL(objectUrl ?? src!, document.baseURI);
      if (retryToken > 0 && ["http:", "https:"].includes(modelUrl.protocol) && modelUrl.origin === location.origin) modelUrl.searchParams.set("objex-retry", String(retryToken));
      element.src = modelUrl.href;
      host.current.append(element);
    }).catch(fail);
    return () => {
      disposed = true;
      arPreparation.abort();
      preparedQuickLook.current = null;
      prepared?.dispose();
      nativeLink?.removeAttribute("href");
      clearTimeout(timeout);
      clearInterval(availabilityTimer);
      window.removeEventListener("focus", updateAvailability);
      element?.removeEventListener("load", loaded);
      element?.removeEventListener("error", fail);
      element?.removeEventListener("ar-status", statusChanged);
      element?.remove();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      viewer.current = null;
    };
  }, [src, file, localFile, alt, retryToken, preparationAttempt, initialScale]);

  const resetCamera = async () => {
    const element = viewer.current;
    if (!element) return;
    element.autoRotate = false;
    setAutoRotate(false);
    element.resetTurntableRotation();
    element.cameraOrbit = INITIAL_ORBIT;
    element.cameraTarget = "auto auto auto";
    element.fieldOfView = "auto";
    // Reevaluate the declarative camera settings after user orbit/pan.
    element.requestUpdate("cameraOrbit");
    element.requestUpdate("cameraTarget");
    element.requestUpdate("fieldOfView");
    await element.updateComplete;
    element.jumpCameraToGoal();
  };
  const toggleRotation = () => {
    if (!viewer.current) return;
    viewer.current.autoRotate = !autoRotate;
    setAutoRotate(!autoRotate);
  };
  const launchAR = async () => {
    const element = viewer.current;
    if (!element?.canActivateAR || !window.isSecureContext) {
      setArMessage("AR is unavailable here. Continue in 3D or open this HTTPS page on a supported phone.");
      return;
    }
    element.autoRotate = false;
    setAutoRotate(false);
    setArMessage("AR launch requested. Follow your device viewer instructions; you can return to 3D at any time.");
    if (file && isIOSQuickLookDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints)) {
      if (iosPreparation !== "ready" || !preparedQuickLook.current || !quickLookLink.current) {
        setArMessage("Wait for iOS AR preparation to finish, or retry preparation if it failed.");
        return;
      }
      // Prepared before this user gesture. A .usdz filename and direct image child
      // let Safari recognise the asset; keep its URL alive after the click.
      quickLookLink.current.click();
      return;
    }
    try {
      // Call directly within the click gesture, essential for Quick Look/native launch.
      await element.activateAR();
    } catch {
      setArMessage("AR could not open. Allow camera access if prompted, check device support, and try again.");
    }
  };
  const ready = phase === "ready";

  return <section aria-label="Interactive 3D model viewer" className="space-y-6">
    <div className="relative overflow-hidden rounded-card border border-border bg-surface">
      <div ref={host} data-testid="viewer-host" aria-busy={phase === "loading"} className={phase === "error" ? "invisible" : undefined} style={{ height: "clamp(300px, 55svh, 520px)" }} />
      {phase === "loading" && <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-surface/90 p-6"><p role="status" className="text-small text-muted">Loading 3D model…</p></div>}
      {phase === "error" && <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 p-6 text-center"><p role="alert" className="max-w-md text-small text-error">{error}</p><Button onClick={onRetry}>Retry loading model</Button></div>}
    </div>
    <p className="text-small text-muted">Drag or use arrow keys to rotate. Pinch, scroll or use the zoom buttons to zoom.</p>
    <div className="flex flex-wrap gap-2" aria-label="Camera controls">
      <button type="button" className={controlClass} disabled={!ready} onClick={() => viewer.current?.zoom(1)}><ZoomIn size={20} aria-hidden="true" />Zoom in</button>
      <button type="button" className={controlClass} disabled={!ready} onClick={() => viewer.current?.zoom(-1)}><ZoomOut size={20} aria-hidden="true" />Zoom out</button>
      <button type="button" className={controlClass} disabled={!ready} onClick={resetCamera}><RotateCcw size={20} aria-hidden="true" />Reset view</button>
      <button type="button" className={controlClass} disabled={!ready} aria-pressed={autoRotate} onClick={toggleRotation}>{autoRotate ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}Auto-rotate {autoRotate ? "on" : "off"}</button>
    </div>
    <section aria-labelledby="model-dimensions" className="rounded-card border border-border bg-surface p-5">
      <h2 id="model-dimensions" className="text-h3 font-semibold">{file ? "Original geometry dimensions" : "Model bounding box"}</h2>
      <dl className="my-4 grid grid-cols-3 gap-3">{[
        ["Width (X)", dimensions?.x], ["Depth (Z)", dimensions?.z], ["Height (Y)", dimensions?.y],
      ].map(([label, value]) => <div key={label}><dt className="text-caption text-muted">{label}</dt><dd className="mt-2 font-mono text-small">{typeof value === "number" ? `${(value * 100).toFixed(1)} cm` : "—"}</dd></div>)}</dl>
      <p className="text-small leading-relaxed text-muted">Geometry dimensions in the GLB’s metre-based coordinate system. These are not verified physical product dimensions. {sample ? "This sample is not a real product; confirm actual size with a seller or your own measurements." : "Model geometry cannot establish physical size; confirm dimensions with a seller or your own measurements."} AR resizing does not change these values.</p>
      {ready && !dimensions && <p role="status" className="mt-3 text-small text-warning">Bounding box dimensions are unavailable for this model.</p>}
    </section>
    <section aria-labelledby="ar-heading" className="space-y-4">
      <h2 id="ar-heading" className="text-h2 font-semibold">Experience it in your space.</h2>
      {file && arScale && <div className="rounded-card border border-border bg-surface p-5">
        <h3 className="text-h3 font-semibold">Initial AR preview dimensions</h3>
        <dl className="my-4 grid grid-cols-3 gap-3">{[
          ["Width", arScale.dimensions.x], ["Depth", arScale.dimensions.z], ["Height", arScale.dimensions.y],
        ].map(([label, value]) => <div key={label}><dt className="text-caption text-muted">{label}</dt><dd className="mt-2 font-mono text-small">{(Number(value) * 100).toFixed(1)} cm</dd></div>)}</dl>
        <p className="text-small text-muted">{arScale.reason ? `Unusually ${arScale.reason === "small" ? "small" : "large"} import. Applied ${arScale.factor.toFixed(2)}× uniformly for an initial visual preview.` : "The initial AR preview uses the original geometry scale."} These are preview dimensions, not verified product dimensions. Original geometry dimensions are shown above. Pinch-to-scale remains enabled.</p>
      </div>}
      <Button type="button" disabled={!ready || !arAvailable || iosPreparation === "preparing" || iosPreparation === "failed"} onClick={launchAR} aria-describedby="ar-help"><Maximize size={20} aria-hidden="true" />View in AR</Button>
      {iosPreparation === "preparing" && <p role="status" className="text-small text-muted">Preparing your model for iOS AR… Keep this page open.</p>}
      {iosNote && <p role={iosPreparation === "failed" ? "alert" : "status"} className="text-small text-muted">{iosNote}</p>}
      {iosPreparation === "failed" && <Button onClick={() => { setIOSPreparation("preparing"); setIOSNote(""); setPreparationAttempt(value => value + 1); }}>Retry iOS AR preparation</Button>}
      {file && <a ref={quickLookLink} rel="ar" download="imported-model.usdz" hidden aria-hidden="true">
        {/* Safari Quick Look requires an image as the link's direct child. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" />
      </a>}
      <p id="ar-help" className="text-small leading-relaxed text-muted">{!ready ? "AR becomes available after the model loads on a supported device." : !secure ? "AR needs HTTPS. Open a secure link on a supported Android or iOS device. The 3D viewer remains available here." : arAvailable ? (localFile ? "AR support detected. This local file can use WebXR on compatible Android browsers or iOS Quick Look. Quick Look prepares USDZ from your loaded model." : "AR support detected. Your device will attempt WebXR, Android Scene Viewer or iOS Quick Look. Launch and camera access may still depend on device settings.") : (localFile ? "AR is unavailable here. Try Safari on a supported iPhone/iPad or an Android browser with immersive WebXR support over HTTPS. The imported model remains available in 3D." : "AR is unavailable in this browser or device. You can still rotate and zoom in 3D. Open this HTTPS page in Chrome on an AR-capable Android phone or Safari on a supported iPhone/iPad.")}</p>
      {localFile && <p className="text-small leading-relaxed text-muted">Local files cannot be downloaded by Android Scene Viewer, so that native mode is disabled for imports. Use WebXR or iOS Quick Look instead. Keep this tab open while AR prepares the model.</p>}
      <p className="text-small leading-relaxed text-muted">Find a horizontal surface in good light. Follow your device’s placement controls, drag to move, use rotation gestures and pinch to scale uniformly. Native controls vary; proportions are preserved. AR is a visual preview, not a fit or measurement check.</p>
      <p role="status" aria-live="polite" className="text-small text-accent">{arMessage}</p>
    </section>
  </section>;
}
