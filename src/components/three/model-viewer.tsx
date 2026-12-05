"use client";

import { useEffect, useRef, useState } from "react";
import type { ModelViewerElement } from "@google/model-viewer";
import {
  Maximize,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Badge, Metrics, Disclosure } from "@/features/planning/visual-ui";
import { Button } from "@/components/ui/button";
import {
  matchesConfiguredDimensions,
  quickLookLaunchUrl,
  type CatalogueCalibration,
} from "@/features/planning/calibration";
import {
  importedPreviewScale,
  type ImportedScale,
} from "@/lib/ar/imported-scale";
import {
  isIOSQuickLookDevice,
  type PreparedUsdz,
  type ConversionViewer,
} from "@/lib/ar/imported-usdz";

type Props = {
  alt: string;
  sample?: boolean;
  onModelError?: () => void;
  calibration?: CatalogueCalibration;
  iosSrc?: string;
  physicalDimensions?: {
    width?: number;
    depth?: number;
    height?: number;
    confirmed?: boolean;
  };
} & ({ src: string; file?: never } | { file: File; src?: never });
type Dimensions = { x: number; y: number; z: number };
const INITIAL_ORBIT = "30deg 75deg 105%";
const controlClass =
  "inline-flex min-h-12 min-w-11 items-center justify-center gap-2 rounded-control border border-border px-3 text-small disabled:cursor-not-allowed disabled:opacity-40 hover:enabled:bg-surface";

/** Client-only custom-element lifecycle. A new source or retry starts a clean session. */
export function ModelViewer(props: Props) {
  const [attempt, setAttempt] = useState(0);
  return (
    <ViewerSession
      key={`${props.src ?? props.file?.name}:${attempt}`}
      {...props}
      retryToken={attempt}
      onRetry={() => setAttempt((value) => value + 1)}
    />
  );
}

function ViewerSession({
  src,
  file,
  alt,
  sample = true,
  calibration,
  iosSrc,
  physicalDimensions,
  onModelError,
  retryToken,
  onRetry,
}: Props & { retryToken: number; onRetry: () => void }) {
  const localFile = Boolean(file) || Boolean(src?.startsWith("blob:"));
  const fixed = Boolean(calibration) && !localFile;
  const calibrationOkay = useRef(!fixed);
  const [dimensionMatch, setDimensionMatch] = useState<boolean | null>(null);
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<ModelViewerElement | null>(null);
  const quickLookLink = useRef<HTMLAnchorElement>(null);
  const preparedQuickLook = useRef<PreparedUsdz | null>(null);
  const [iosPreparation, setIOSPreparation] = useState<
    "not-needed" | "preparing" | "ready" | "failed"
  >("not-needed");
  const [iosNote, setIOSNote] = useState("");
  const [preparationAttempt, setPreparationAttempt] = useState(0);
  const errorCallback = useRef(onModelError);
  useEffect(() => {
    errorCallback.current = onModelError;
  }, [onModelError]);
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
      const contextLost =
        (event as CustomEvent<{ type?: string }> | undefined)?.detail?.type ===
        "webglcontextlost";
      setError(
        contextLost
          ? "Your device ran out of graphics memory showing this model. Reload the page and try a smaller or lower-resolution model."
          : "The 3D model could not be loaded. Check your connection and WebGL support, then retry.",
      );
    };
    const updateAvailability = () => {
      if (!disposed) {
        setSecure(window.isSecureContext);
        setArAvailable(
          Boolean(
            window.isSecureContext &&
            element?.loaded &&
            element.canActivateAR &&
            (!fixed || calibrationOkay.current),
          ),
        );
      }
    };
    const loaded = () => {
      if (disposed || !element) return;
      clearTimeout(timeout);
      const size = element.getDimensions();
      if (fixed && calibration) {
        calibrationOkay.current = matchesConfiguredDimensions(
          size,
          calibration,
        );
        setDimensionMatch(calibrationOkay.current);
      }
      if (!originalDimensions.current) {
        originalDimensions.current = { x: size.x, y: size.y, z: size.z };
        if (
          [size.x, size.y, size.z].every(
            (value) => Number.isFinite(value) && value >= 0,
          )
        )
          setDimensions(originalDimensions.current);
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
          } catch {
            fail();
            return;
          }
        }
      }
      if (disposed) return;
      setPhase("ready");
      updateAvailability();
      if (
        (file || (fixed && !iosSrc)) &&
        isIOSQuickLookDevice(
          navigator.userAgent,
          navigator.platform,
          navigator.maxTouchPoints,
        )
      ) {
        setIOSPreparation("preparing");
        setIOSNote("");
        void import("@/lib/ar/imported-usdz")
          .then(async ({ prepareImportedUsdz }) => {
            let conversionFile = file;
            if (!conversionFile) {
              const response = await fetch(src!, {
                signal: arPreparation.signal,
              });
              if (!response.ok)
                throw new Error(
                  "The hosted catalogue GLB could not be prepared for iOS.",
                );
              conversionFile = new File(
                [await response.blob()],
                "catalogue-model.glb",
                { type: "model/gltf-binary" },
              );
            }
            const asset = await prepareImportedUsdz(
              element! as unknown as ConversionViewer,
              conversionFile,
              arPreparation.signal,
            );
            if (disposed) {
              asset.dispose();
              return;
            }
            prepared = asset;
            preparedQuickLook.current = asset;
            const link = nativeLink;
            if (!link) {
              asset.dispose();
              throw new Error("The Quick Look launch link is unavailable.");
            }
            link.href = quickLookLaunchUrl(asset.url, fixed);
            setIOSPreparation("ready");
            setIOSNote(
              asset.adaptedMaterials
                ? "iOS AR is prepared from your model. Unlit materials were adapted to PBR in the AR copy only; lighting may differ. Your web model is unchanged."
                : fixed
                  ? "iOS asset prepared at the configured geometry scale. Native-device rendering and scale locking still require physical testing."
                  : "iOS AR is prepared from your imported model.",
            );
          })
          .catch((problem) => {
            if (disposed || arPreparation.signal.aborted) return;
            setIOSPreparation("failed");
            setIOSNote(
              problem instanceof Error
                ? problem.message
                : "iOS AR preparation failed. Try another export; your model remains available in 3D.",
            );
          });
      }
    };
    const statusChanged = (event: Event) => {
      const status = (event as CustomEvent<{ status: string }>).detail.status;
      const messages: Record<string, string> = {
        "session-started":
          "Move your phone slowly to find a horizontal surface, then place the object.",
        "object-placed": fixed
          ? "Object placed at its configured scale. Move or rotate it where supported; resizing is disabled."
          : "Object placed. Use the viewer gestures to move, rotate and uniformly scale it.",
        "not-presenting": "AR session ended. You can continue exploring in 3D.",
        failed:
          "AR could not start. Check device support and camera permission, or continue in 3D.",
      };
      if (!disposed) setArMessage(messages[status] ?? "");
      updateAvailability();
    };
    const timeout = window.setTimeout(fail, 60000);
    const availabilityTimer = window.setInterval(updateAvailability, 1500);
    window.addEventListener("focus", updateAvailability);
    // No runtime import during SSR: model-viewer depends on browser APIs.
    void import("@google/model-viewer")
      .then(() => {
        if (disposed || !host.current) return;
        element = document.createElement("model-viewer") as ModelViewerElement;
        viewer.current = element;
        const attributes: Record<string, string> = {
          alt,
          "camera-controls": "",
          "touch-action": "pan-y",
          loading: "eager",
          ar: "",
          "ar-modes": localFile
            ? "webxr quick-look"
            : "webxr scene-viewer quick-look",
          "ar-placement": "floor",
          "ar-scale": fixed ? "fixed" : "auto",
          "camera-orbit": INITIAL_ORBIT,
          "camera-target": "auto auto auto",
          "field-of-view": "auto",
          "shadow-intensity": "1",
          "environment-image": "neutral",
        };
        if (iosSrc) attributes["ios-src"] = iosSrc;
        if (file && initialScale !== 1)
          attributes.scale = `${initialScale} ${initialScale} ${initialScale}`;
        Object.entries(attributes).forEach(([name, value]) =>
          element!.setAttribute(name, value),
        );
        element.style.cssText =
          "display:block;width:100%;height:100%;background:var(--surface);--poster-color:var(--surface);";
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
        if (file)
          objectUrl = URL.createObjectURL(
            new Blob([file], { type: "model/gltf-binary" }),
          );
        const modelUrl = new URL(objectUrl ?? src!, document.baseURI);
        if (
          retryToken > 0 &&
          ["http:", "https:"].includes(modelUrl.protocol) &&
          modelUrl.origin === location.origin
        )
          modelUrl.searchParams.set("objex-retry", String(retryToken));
        element.src = modelUrl.href;
        host.current.append(element);
      })
      .catch(fail);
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
  }, [
    src,
    file,
    localFile,
    alt,
    retryToken,
    preparationAttempt,
    initialScale,
    fixed,
    calibration,
    iosSrc,
  ]);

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
      setArMessage(
        "AR is unavailable here. Continue in 3D or open this HTTPS page on a supported phone.",
      );
      return;
    }
    element.autoRotate = false;
    setAutoRotate(false);
    setArMessage(
      "AR launch requested. Follow your device viewer instructions; you can return to 3D at any time.",
    );
    if (
      (file || (fixed && !iosSrc)) &&
      isIOSQuickLookDevice(
        navigator.userAgent,
        navigator.platform,
        navigator.maxTouchPoints,
      )
    ) {
      if (
        iosPreparation !== "ready" ||
        !preparedQuickLook.current ||
        !quickLookLink.current
      ) {
        setArMessage(
          "Wait for iOS AR preparation to finish, or retry preparation if it failed.",
        );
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
      setArMessage(
        "AR could not open. Allow camera access if prompted, check device support, and try again.",
      );
    }
  };
  const ready = phase === "ready";

  return (
    <section aria-label="Interactive 3D model viewer" className="space-y-4">
      <div className="relative overflow-hidden rounded-[20px] border border-border bg-[#EDEFE9]">
        <div className="pointer-events-none absolute top-3 left-3 z-10">
          <span key={phase} className={ready ? "stage-ready" : ""}>
            <Badge>
              {ready
                ? "Model ready"
                : phase === "error"
                  ? "Model unavailable"
                  : "Loading model"}
            </Badge>
          </span>
        </div>
        <div
          ref={host}
          data-testid="viewer-host"
          aria-busy={phase === "loading"}
          className={phase === "error" ? "invisible" : undefined}
          style={{ height: "clamp(340px, 52svh, 560px)" }}
        />
        {phase === "loading" && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface/90 p-6">
            <span
              className="h-8 w-8 rounded-full border-2 border-border border-t-accent motion-safe:animate-spin"
              aria-hidden="true"
            />
            <p role="status" className="text-small text-muted">
              Loading 3D model…
            </p>
          </div>
        )}
        {phase === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 p-6 text-center">
            <p role="alert" className="max-w-md text-small text-error">
              {error}
            </p>
            <Button onClick={onRetry}>Retry loading model</Button>
          </div>
        )}
      </div>
      <div className="viewer-toolbar">
        <p className="text-caption text-muted">
          Drag to rotate · Pinch to zoom
        </p>
        <div className="viewer-controls" aria-label="Camera controls">
          <button
            type="button"
            className={controlClass + " !flex-col !gap-1 !px-2"}
            aria-label="Zoom in"
            title="Zoom in"
            disabled={!ready}
            onClick={() => viewer.current?.zoom(1)}
          >
            <ZoomIn size={18} />
            <span aria-hidden="true">Zoom +</span>
          </button>
          <button
            type="button"
            className={controlClass + " !flex-col !gap-1 !px-2"}
            aria-label="Zoom out"
            title="Zoom out"
            disabled={!ready}
            onClick={() => viewer.current?.zoom(-1)}
          >
            <ZoomOut size={18} />
            <span aria-hidden="true">Zoom −</span>
          </button>
          <button
            type="button"
            className={controlClass + " !flex-col !gap-1 !px-2"}
            aria-label="Reset view"
            title="Reset view"
            disabled={!ready}
            onClick={resetCamera}
          >
            <RotateCcw size={18} />
            <span aria-hidden="true">Reset</span>
          </button>
          <button
            type="button"
            className={controlClass + " !flex-col !gap-1 !px-2"}
            aria-label={`Auto-rotate ${autoRotate ? "on" : "off"}`}
            title={`Auto-rotate ${autoRotate ? "on" : "off"}`}
            disabled={!ready}
            aria-pressed={autoRotate}
            onClick={toggleRotation}
          >
            {autoRotate ? <Pause size={18} /> : <Play size={18} />}
            <span aria-hidden="true">{autoRotate ? "Pause" : "Rotate"}</span>
          </button>
        </div>
      </div>
      <Button
        type="button"
        className="w-full"
        disabled={
          !ready ||
          !arAvailable ||
          iosPreparation === "preparing" ||
          iosPreparation === "failed"
        }
        onClick={launchAR}
        aria-describedby="ar-help"
      >
        <Maximize size={20} aria-hidden="true" />
        View in your room
      </Button>
      <p className="safety-note">
        {fixed
          ? "Visual preview only. Confirm fit using actual measurements."
          : "Visual preview — not to scale. Confirm physical equipment dimensions separately."}
      </p>
      {fixed && (
        <section
          className="safety-note"
          aria-label="Configured catalogue scale"
        >
          <p className="font-semibold">
            {dimensionMatch === false
              ? "Model dimensions mismatch"
              : calibration!.statusLabel
                ? calibration!.statusLabel
                : calibration!.status === "matched"
                  ? "Model dimensions matched"
                  : "Approximate model preview · dimensions require confirmation"}{" "}
            · Fixed-scale preview
          </p>
          <p>
            Configured W × D × H: {(calibration!.dimensions.x * 100).toFixed(0)}{" "}
            × {(calibration!.dimensions.z * 100).toFixed(0)} ×{" "}
            {(calibration!.dimensions.y * 100).toFixed(0)} cm.
          </p>
          <p>
            Move your phone slowly to detect the floor. Place, move or rotate
            where supported. The model maintains its configured size; camera
            zoom only changes your view.
          </p>
          {calibration!.note && <p>{calibration!.note}</p>}
          {calibration!.status === "provisional" && (
            <p>
              Walking-frame height is an 88 cm model configuration, not a
              confirmed overall product height.
            </p>
          )}
          <p>
            Numerical matching is not independent physical verification.
            Native-device fixed-scale behaviour requires physical testing.
          </p>
          {dimensionMatch === false && (
            <p role="alert">
              Model dimensions differ from configured metadata. AR is disabled;
              continue in 3D and review the asset.
            </p>
          )}
        </section>
      )}
      {file &&
        dimensions &&
        physicalDimensions?.confirmed &&
        ((physicalDimensions.width !== undefined &&
          Math.abs(physicalDimensions.width - dimensions.x * 100) > 2) ||
          (physicalDimensions.depth !== undefined &&
            Math.abs(physicalDimensions.depth - dimensions.z * 100) > 2) ||
          (physicalDimensions.height !== undefined &&
            Math.abs(physicalDimensions.height - dimensions.y * 100) > 2)) && (
          <p className="safety-note" role="status">
            Imported geometry differs from your confirmed physical measurements.
            This uncalibrated preview does not change those measurements; verify
            dimensions separately.
          </p>
        )}
      <p id="ar-help" className="text-caption text-muted">
        {!ready
          ? "AR is available after loading on a supported phone."
          : !secure
            ? "AR needs HTTPS. Continue in 3D or open a secure link."
            : arAvailable
              ? "AR support detected. Camera permission may be required."
              : "AR unavailable on this device. Continue in 3D or use a supported phone."}
      </p>
      {iosPreparation === "preparing" && (
        <p role="status" className="text-small text-muted">
          Preparing your model for iOS AR… Keep this page open.
        </p>
      )}
      {iosPreparation === "failed" && (
        <>
          <p role="alert" className="text-small text-error">
            {iosNote}
          </p>
          <Button
            onClick={() => {
              setIOSPreparation("preparing");
              setIOSNote("");
              setPreparationAttempt((value) => value + 1);
            }}
          >
            Retry iOS AR preparation
          </Button>
        </>
      )}
      {(file || (fixed && !iosSrc)) && (
        <a
          ref={quickLookLink}
          rel="ar"
          download={fixed ? "ruang-catalogue.usdz" : "imported-model.usdz"}
          hidden
          aria-hidden="true"
        >
          {/* Safari Quick Look requires an image as the link's direct child. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt=""
            src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
          />
        </a>
      )}
      <p role="status" aria-live="polite" className="text-small text-accent">
        {arMessage}
      </p>
      <section aria-labelledby="model-dimensions">
        <h2 id="model-dimensions" className="text-small font-semibold">
          {file ? "Original geometry dimensions" : "Model bounding box"}
        </h2>
        <Metrics
          values={[
            [
              "Width (X)",
              dimensions ? `${(dimensions.x * 100).toFixed(1)} cm` : "—",
            ],
            [
              "Depth (Z)",
              dimensions ? `${(dimensions.z * 100).toFixed(1)} cm` : "—",
            ],
            [
              "Height (Y)",
              dimensions ? `${(dimensions.y * 100).toFixed(1)} cm` : "—",
            ],
          ]}
        />
        <p className="text-caption text-muted">
          Model dimensions · Not verified physical product dimensions
        </p>
        {ready && !dimensions && (
          <p role="status" className="mt-2 text-small text-warning">
            Bounding box dimensions are unavailable for this model.
          </p>
        )}
      </section>
      {file && arScale && (
        <section>
          <h3 className="text-small font-semibold">
            Initial AR preview dimensions
          </h3>
          <Metrics
            values={[
              ["Width", `${(arScale.dimensions.x * 100).toFixed(1)} cm`],
              ["Depth", `${(arScale.dimensions.z * 100).toFixed(1)} cm`],
              ["Height", `${(arScale.dimensions.y * 100).toFixed(1)} cm`],
            ]}
          />
          <p className="text-caption text-muted">
            Adjusted visual preview · Pinch scaling enabled
          </p>
        </section>
      )}
      <Disclosure title="Model details">
        <p>
          Geometry dimensions use the GLB’s metre-based coordinate system. They
          are not verified physical product dimensions. AR resizing does not
          change original geometry measurements.{" "}
          {sample
            ? "This is a licensed sample, not verified care equipment."
            : "Confirm actual dimensions with your supplier or by measuring the equipment."}
        </p>
        {file && arScale && (
          <p>
            {arScale.reason
              ? `Unusually ${arScale.reason === "small" ? "small" : "large"} model: ${arScale.factor.toFixed(2)}× uniform initial preview adjustment.`
              : "Initial preview uses original geometry scale."}{" "}
            Original proportions are preserved; adjusted preview dimensions are
            not verified product dimensions.
          </p>
        )}
      </Disclosure>
      <Disclosure title="AR requirements">
        <p>
          Use a supported iPhone/iPad in Safari or a compatible Android browser
          over HTTPS. Find a well-lit horizontal surface.{" "}
          {fixed
            ? "Move or rotate where supported. Pinch resizing is disabled; camera movement changes apparent size only."
            : "Follow native placement controls to move, rotate and pinch to scale uniformly."}
        </p>
        <p>
          {localFile
            ? "Imports use WebXR or iOS Quick Look. Android Scene Viewer cannot download local Blob URLs and is disabled for imports. Keep this tab open during preparation."
            : "Hosted models can use WebXR, Android Scene Viewer or iOS Quick Look, depending on device support."}
        </p>
        {iosNote && iosPreparation !== "failed" && <p>{iosNote}</p>}
        <p>
          {iosSrc
            ? "Quick Look uses the hosted USDZ automatically converted and audited from this exact GLB."
            : "Quick Look prepares USDZ from the actual model."}{" "}
          Support detection does not verify rendering on a physical device. If
          AR fails, return to the 3D viewer.{" "}
          {fixed
            ? "Fixed scale uses configured model dimensions, not a fit, delivery or safety assessment."
            : "Free scaling is not a calibrated fit or safety assessment."}
        </p>
      </Disclosure>
    </section>
  );
}
