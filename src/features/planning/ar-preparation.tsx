import { Disclosure } from "./visual-ui";
export function ARPreparation() {
  return (
    <Disclosure title="AR device tips">
      <ul className="list-disc space-y-2 pl-4">
        <li>
          Use Safari on a supported iPhone or Chrome on a compatible Android
          phone over HTTPS.
        </li>
        <li>
          Allow camera access and move your phone slowly over a well-lit floor.
        </li>
        <li>
          If AR is unavailable, continue in 3D and check fit with measurements.
        </li>
      </ul>
    </Disclosure>
  );
}
