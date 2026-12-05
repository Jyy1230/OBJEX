import type { AIResults } from "./contracts";
export const manualOrientations: AIResults["recommend-layout"]["options"] = [
  {
    orientation: "original",
    title: "Original position",
    recommendation:
      "Review this orientation using your entered dimensions .",
    benefits: [],
    tradeoffs: [],
    measure: [],
  },
  {
    orientation: "rotated",
    title: "Turned sideways",
    recommendation:
      "Compare the same dimensions turned sideways.",
    benefits: [],
    tradeoffs: [],
    measure: [],
  },
];
