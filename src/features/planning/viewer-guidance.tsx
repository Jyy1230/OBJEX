import { viewerGuidanceTitle } from "./viewer-presentation";
import type { CatalogueCalibration } from "./calibration";
export function ViewerGuidance({
  calibration,
  dimensionMatch,
  heightContext,
  showDimensions = true,
}: {
  calibration?: CatalogueCalibration;
  dimensionMatch: boolean | null;
  heightContext?: string;
  showDimensions?: boolean;
}) {
  return (
    <section className="viewer-guidance" aria-label="AR preview guidance">
      <h2>{viewerGuidanceTitle(calibration, dimensionMatch)}</h2>
      {calibration && showDimensions && (
        <p className="viewer-guidance-size">
          {[
            calibration.dimensions.x,
            calibration.dimensions.z,
            calibration.dimensions.y,
          ]
            .map((n) => Number((n * 100).toFixed(0)))
            .join(" × ")}{" "}
          cm
        </p>
      )}
      {calibration?.fixedScale === false && (
        <p className="text-small">{calibration.note}</p>
      )}
      <ul>
        <li>Move your phone slowly to detect the floor.</li>
        <li>Tap to place and rotate the equipment.</li>
      </ul>
      {heightContext && <p className="text-small">{heightContext}</p>}
      <p className="text-small">Confirm fit using actual measurements.</p>
      {dimensionMatch === false && (
        <p role="alert">
          Model size mismatch. AR is unavailable; continue in 3D.
        </p>
      )}
    </section>
  );
}
