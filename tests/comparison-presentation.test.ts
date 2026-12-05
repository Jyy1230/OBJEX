import test from "node:test";
import assert from "node:assert/strict";
import { footprint } from "../src/features/spatial/footprint";
import {
  comparisonOutcome,
  comparisonDifferences,
  spaceAssessment,
} from "../src/features/spatial/comparison-presentation";
import { viewerGuidanceTitle } from "../src/features/planning/viewer-presentation";
import { catalogueCalibrations } from "../src/features/planning/calibration";
import { modelHeightContext } from "../src/features/planning/viewer-presentation";
const fitting = footprint({
  width: 60,
  depth: 80,
  roomWidth: 70,
  roomDepth: 100,
});
const notFitting = footprint({
  width: 90,
  depth: 120,
  roomWidth: 70,
  roomDepth: 100,
});
test("all comparison outcomes identify the calculated options without recommending A by position", () => {
  assert.equal(comparisonOutcome([fitting, fitting]), "Both options fit");
  assert.equal(
    comparisonOutcome([notFitting, notFitting]),
    "Neither option fits",
  );
  assert.equal(comparisonOutcome([fitting, notFitting]), "Only Option A fits");
  assert.equal(comparisonOutcome([notFitting, fitting]), "Only Option B fits");
  assert.equal(comparisonOutcome([fitting, null]), "Measurements needed");
});
test("space assessments preserve evaluated axis signs and exact fits instead of clamping overflow to zero", () => {
  assert.deepEqual(spaceAssessment(notFitting), [
    "20 cm more width",
    "20 cm more length",
  ]);
  assert.deepEqual(spaceAssessment(fitting), [
    "10 cm width left",
    "20 cm length left",
  ]);
  assert.deepEqual(spaceAssessment(null), ["Measurements needed"]);
  const exact = footprint({
    width: 60,
    depth: 80,
    roomWidth: 60,
    roomDepth: 80,
  });
  assert.deepEqual(spaceAssessment(exact), [
    "0 cm width left",
    "0 cm length left",
  ]);
  const rotated = footprint({
    width: 90,
    depth: 200,
    roomWidth: 220,
    roomDepth: 100,
  });
  assert.deepEqual(spaceAssessment(rotated), [
    "20 cm width left",
    "10 cm length left",
  ]);
});
test("difference points use actual areas and comparable prices only, preserving exact calculation values", () => {
  const areas = [6600, 4687];
  const before = JSON.stringify(areas);
  const rows = comparisonDifferences(
    areas,
    [fitting, fitting],
    [
      { amount: 599, kind: "purchase" },
      { amount: 599, kind: "purchase" },
    ],
  );
  assert.equal(rows[0].value, "29%");
  assert.match(rows[1].after, /purchase/);
  assert.equal(JSON.stringify(areas), before);
  assert.equal(
    comparisonDifferences(
      [6600, 6600],
      [fitting, fitting],
      [
        { amount: 599, kind: "purchase" },
        { amount: 599, kind: "monthly-rental" },
      ],
    ).length,
    0,
  );
  assert.equal(
    comparisonDifferences(
      [null, null],
      [null, null],
      [{ amount: null, kind: "purchase" }, undefined],
    ).length,
    0,
  );
  const fewer = footprint({
    width: 80,
    depth: 110,
    roomWidth: 70,
    roomDepth: 100,
  });
  const differences = comparisonDifferences(
    [10800, 8800],
    [notFitting, fewer],
    [undefined, undefined],
  );
  assert.ok(
    differences.some(
      (p) => p.after.includes("additional width") && p.value === "10 cm",
    ),
  );
});
test("compact guidance retains product-specific heights and honest size statuses", () => {
  const bed = catalogueCalibrations["bed-003"];
  assert.equal(viewerGuidanceTitle(bed, true), "Fixed-scale AR preview");
  assert.equal(viewerGuidanceTitle(bed, null), "Approximate-size preview");
  assert.equal(viewerGuidanceTitle(bed, false), "Approximate-size preview");
  assert.equal(
    viewerGuidanceTitle(catalogueCalibrations["wf-001"], true),
    "Approximate-size preview",
  );
  const high = modelHeightContext("bed-003", bed.dimensions.y)!;
  assert.match(high, /102 cm/);
  assert.match(high, /48–72 cm/);
  assert.match(high, /unconfirmed/);
  const low = modelHeightContext(
    "bed-004",
    catalogueCalibrations["bed-004"].dimensions.y,
  )!;
  assert.match(low, /59 cm/);
  assert.match(low, /20–60 cm/);
  assert.equal(modelHeightContext("wc-001", 0.94), undefined);
});
