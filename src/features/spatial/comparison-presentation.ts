import type { footprint } from "./footprint";
type Result = ReturnType<typeof footprint>;
type Price =
  | {
      amount: number | null;
      kind: "purchase" | "monthly-rental" | "rental-package";
      quantity?: number;
    }
  | undefined;
export function comparisonOutcome(results: Result[]) {
  if (results.length !== 2 || results.some((r) => !r))
    return "Measurements needed";
  return results[0]!.footprintFits
    ? results[1]!.footprintFits
      ? "Both options fit"
      : "Only Option A fits"
    : results[1]!.footprintFits
      ? "Only Option B fits"
      : "Neither option fits";
}
export const rounded = (n: number) => Number(n.toFixed(2));
export function spaceAssessment(r: Result) {
  return r
    ? [
        { axis: "width", value: r.unusedWidth },
        { axis: "length", value: r.unusedDepth },
      ].map(
        ({ axis, value }) =>
          `${rounded(Math.abs(value))} cm ${value < 0 ? "more " + axis : axis + " left"}`,
      )
    : ["Measurements needed"];
}
export function comparisonDifferences(
  areas: (number | null)[],
  results: Result[],
  prices: Price[],
) {
  const points: { before: string; value: string; after: string }[] = [];
  if (
    areas.length === 2 &&
    areas.every((a) => a !== null && a > 0) &&
    areas[0] !== areas[1]
  )
    points.push({
      before: `Option ${areas[0]! < areas[1]! ? "A" : "B"} takes up `,
      value: `${Number((100 * (1 - Math.min(...(areas as number[])) / Math.max(...(areas as number[])))).toFixed(1))}%`,
      after: " less floor space.",
    });
  if (results.every((r) => r && !r.footprintFits))
    for (const [key, label] of [
      ["unusedWidth", "width"],
      ["unusedDepth", "length"],
    ] as const) {
      const a = Math.max(0, -results[0]![key]),
        b = Math.max(0, -results[1]![key]);
      if (a !== b)
        points.push({
          before: `Option ${a < b ? "A" : "B"} needs `,
          value: `${rounded(Math.abs(a - b))} cm`,
          after: ` less additional ${label}.`,
        });
    }
  const a = prices[0],
    b = prices[1];
  if (
    typeof a?.amount === "number" &&
    typeof b?.amount === "number" &&
    a.kind === b.kind &&
    (a.quantity ?? 1) === (b.quantity ?? 1) &&
    a.amount === b.amount
  )
    points.push({
      before: "Both have an indicative ",
      value: `RM${a.amount.toLocaleString("en-MY")}`,
      after:
        a.kind === "monthly-rental"
          ? " monthly rental price."
          : " purchase price.",
    });
  return points;
}
