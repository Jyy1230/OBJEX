import type { Side, DoorwayInput } from "./types";
export const sideLabels: Record<Side, string> = {
  left: "Left side",
  right: "Right side",
  front: "Front",
  rear: "Back",
};
export const purposeLabels: Record<string, string> = {
  "Caregiver access": "Space for a caregiver",
  "Patient transfer area": "Space to move between equipment",
  "Walking space": "Space to walk past",
  "Equipment access": "Space to use the equipment",
  "Custom allowance": "Other purpose",
};
export const purposeText = (value: string) => purposeLabels[value] ?? value;
export const sideText = (value: string) => sideLabels[value as Side] ?? value;
export const modeText = (value?: string) =>
  value === "advanced" ? "Equipment + extra space" : "Equipment only";
export const orientationText = (value?: string) =>
  value === "original"
    ? "Position A"
    : value === "rotated"
      ? "Position B"
      : "Try both directions";
const arrangements: Record<string, string> = {
  assembled: "As shown",
  folded: "Folded",
  disassembled: "Taken apart",
  custom: "Other arrangement",
};
export const arrangementText = (value?: string) =>
  arrangements[value ?? ""] ?? "I'm not sure yet";
/** UI selection only: retain stored enum contract and require fresh width confirmation. */
export function chooseTransport(
  input: DoorwayInput,
  configuration: DoorwayInput["configuration"],
): DoorwayInput {
  return {
    ...input,
    configuration,
    transportWidth: undefined,
    confirmed: false,
  };
}
