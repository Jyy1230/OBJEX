import test from "node:test";
import assert from "node:assert/strict";
import {
  comparisonCriteriaError,
  comparisonView,
} from "../src/features/spatial/comparison-workflow";
import { blankAllowances } from "../src/features/spatial/types";
import { compareSpatial, checkDoorway } from "../src/features/spatial/engine";
test("comparison validates shared criteria independently, with reviewed allowances and bounded doorway settings", () => {
  assert.equal(
    comparisonCriteriaError({ roomWidth: 180, roomDepth: 240, mode: "basic" }),
    "",
  );
  const allowances = blankAllowances();
  for (const side of ["left", "right", "front", "rear"] as const)
    allowances[side].value = 20;
  assert.match(
    comparisonCriteriaError({
      roomWidth: 180,
      roomDepth: 240,
      mode: "advanced",
      allowances,
    }),
    /confirm/,
  );
  assert.equal(
    comparisonCriteriaError({
      roomWidth: 180,
      roomDepth: 240,
      mode: "advanced",
      allowances,
      allowancesConfirmed: true,
    }),
    "",
  );
  for (const value of [-1, Infinity, 10001])
    assert.notEqual(
      comparisonCriteriaError({
        roomWidth: 180,
        roomDepth: 240,
        comparisonDoorwayWidth: value,
      }),
      "",
    );
  assert.notEqual(
    comparisonCriteriaError({
      roomWidth: 180,
      roomDepth: 240,
      comparisonDoorwayExtra: 5,
    }),
    "",
  );
  assert.equal(comparisonView("unknown"), "setup");
  assert.equal(comparisonView("details"), "details");
});
test("doorway extra and shared comparison stay independent from original measurements", () => {
  const allowances = blankAllowances();
  allowances.left.value = 50;
  allowances.right.value = 50;
  allowances.front.value = 20;
  allowances.rear.value = 20;
  const scenario = {
    roomWidth: 180,
    roomDepth: 240,
    mode: "advanced" as const,
    allowances,
    allowancesConfirmed: true,
    orientation: "original" as const,
    comparisonDoorwayWidth: 80,
    comparisonDoorwayExtra: 5,
  };
  const options = [
    {
      id: "a",
      category: "Hospital Beds",
      measurements: { width: 90, depth: 200, confirmed: true, roomWidth: 999 },
      doorway: {
        doorwayWidth: 100,
        transportWidth: 90,
        configuration: "assembled" as const,
        confirmed: true,
      },
    },
    {
      id: "b",
      category: "Hospital Beds",
      measurements: { width: 75, depth: 195, confirmed: true },
      doorway: {
        doorwayWidth: 100,
        transportWidth: 70,
        configuration: "assembled" as const,
        confirmed: true,
      },
    },
  ];
  const before = JSON.stringify({ options, scenario }),
    r = compareSpatial(options, scenario);
  assert.equal(r.rows[0].space?.footprintFits, true);
  assert.equal(r.rows[0].space?.unusedWidth, -10);
  assert.equal(r.rows[0].doorway.remaining, -15);
  assert.equal(r.rows[1].space?.requiredWidth, 175);
  assert.equal(r.rows[1].space?.requiredDepth, 235);
  assert.equal(r.rows[1].doorway.remaining, 5);
  assert.equal(JSON.stringify({ options, scenario }), before);
  assert.equal(
    checkDoorway({ ...options[0].doorway, confirmed: false }).remaining,
    null,
  );
  assert.equal(
    compareSpatial(
      [{ ...options[0], doorway: undefined }, options[1]],
      scenario,
    ).rows[0].doorway.state,
    "Measurements required",
  );
});
