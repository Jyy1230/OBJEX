import type { AIResults } from "./contracts";
export const manualOrientations: AIResults["recommend-layout"]["options"] = [
  {
    orientation: "original",
    title: "Original orientation (0°)",
    recommendation:
      "Review this orientation using your entered dimensions and selected allowances.",
    benefits: [],
    tradeoffs: [],
    measure: [],
  },
  {
    orientation: "rotated",
    title: "Rotated orientation (90°)",
    recommendation:
      "Compare the same dimensions and allowances rotated clockwise.",
    benefits: [],
    tradeoffs: [],
    measure: [],
  },
];
