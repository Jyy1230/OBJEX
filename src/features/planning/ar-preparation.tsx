import { Disclosure } from "./visual-ui";
export function ARPreparation() {
  return (
    <Disclosure title="AR device tips">
      <ul className="list-disc space-y-2 pl-4">
        <li>
          Use Safari on a supported iPhone or Chrome on a compatible Android
          phone, over HTTPS.
        </li>
        <li>
          Wait for the model and iOS preparation, then tap View in AR. Allow
          camera access and scan a clear, well-lit floor.
        </li>
        <li>
          Move, rotate and pinch to scale uniformly. This visual preview is not
          calibrated to physical equipment dimensions.
        </li>
        <li>
          If AR is unavailable or Quick Look is blank, return to 3D and the
          manual space check. Imported-model Quick Look still needs
          physical-device verification.
        </li>
      </ul>
    </Disclosure>
  );
}
