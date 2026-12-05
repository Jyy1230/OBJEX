import test from "node:test";
import assert from "node:assert/strict";
import {
  chooseTransport,
  purposeLabels,
  purposeText,
  sideText,
  modeText,
  orientationText,
  arrangementText,
} from "../src/features/spatial/control-copy";
import { blankAllowances, purposes } from "../src/features/spatial/types";
import { assessPlanning, checkDoorway } from "../src/features/spatial/engine";
import { stepError, restoreSpaceDraft } from "../src/features/spatial/workflow";
import { emptyPlan } from "../src/features/spatial/store";
import { readiness } from "../src/features/spatial/readiness";
test("friendly labels retain all stored purpose, side, mode and orientation values", () => {
  assert.deepEqual(Object.keys(purposeLabels), [...purposes]);
  assert.equal(purposeText("Caregiver access"), "Space for a caregiver");
  assert.equal(purposeText("My legacy purpose"), "My legacy purpose");
  assert.equal(sideText("rear"), "Back");
  assert.equal(modeText("advanced"), "Equipment + extra space");
  assert.equal(orientationText("rotated"), "Position B");
  assert.equal(arrangementText("disassembled"), "Taken apart");
  const fresh = restoreSpaceDraft("bed-003", {});
  assert.equal(fresh.mode, "basic");
  assert.equal(fresh.orientation, "auto");
  assert.equal(fresh.allowances, undefined);
  assert.equal(fresh.confirmed, false);
});
test("extra-space validation, independent values and clockwise rotation retain numerical results", () => {
  const allowances = blankAllowances();
  allowances.left = { value: 10, purpose: "Caregiver access" };
  allowances.right = { value: 20, purpose: "Patient transfer area" };
  allowances.front = { value: 30, purpose: "Walking space" };
  allowances.rear = { value: 40, purpose: "Equipment access" };
  const m = {
    width: 90,
    depth: 200,
    confirmed: true,
    roomWidth: 300,
    roomDepth: 350,
    mode: "advanced" as const,
    orientation: "original" as const,
    allowances,
    allowancesConfirmed: true,
  };
  const before = JSON.stringify(m),
    a = assessPlanning(m),
    b = assessPlanning({ ...m, orientation: "rotated" });
  assert.equal(a.requiredWidth, 120);
  assert.equal(a.requiredDepth, 270);
  assert.equal(b.requiredWidth, 270);
  assert.equal(b.requiredDepth, 120);
  assert.equal(b.values.left, 30);
  assert.equal(b.values.right, 40);
  assert.equal(b.values.front, 20);
  assert.equal(b.values.rear, 10);
  assert.equal(JSON.stringify(m), before);
  assert.match(
    stepError("access", { ...m, allowancesConfirmed: false })!,
    /confirm/i,
  );
  assert.match(
    stepError("access", {
      ...m,
      allowances: {
        ...allowances,
        left: { value: -1, purpose: "Caregiver access" },
      },
    })!,
    /0 to 10,000/,
  );
  assert.match(
    stepError("access", {
      ...m,
      allowances: {
        ...allowances,
        left: { value: 10001, purpose: "Caregiver access" },
      },
    })!,
    /0 to 10,000/,
  );
  assert.equal(
    stepError("access", {
      ...m,
      allowances: {
        ...allowances,
        left: { value: 0, purpose: "Caregiver access" },
      },
    }),
    undefined,
  );
});
test("transport choices clear stale widths/confirmation without inferring folded widths or mutating records", () => {
  const old = {
    doorwayWidth: 80,
    transportWidth: 90,
    extra: 5,
    configuration: "assembled" as const,
    confirmed: true,
  };
  for (const value of [
    "assembled",
    "folded",
    "disassembled",
    "custom",
    undefined,
  ] as const) {
    const next = chooseTransport(old, value);
    assert.equal(next.configuration, value);
    assert.equal(next.transportWidth, undefined);
    assert.equal(next.confirmed, false);
    assert.equal(next.doorwayWidth, 80);
    assert.equal(next.extra, 5);
    assert.equal(checkDoorway(next).state, "Measurements required");
  }
  assert.equal(old.transportWidth, 90);
  assert.equal(old.confirmed, true);
  assert.equal(checkDoorway(old).remaining, -15);
  assert.equal(
    checkDoorway({ ...old, doorwayWidth: 95 }).state,
    "No spare width",
  );
});
test("unfinished doorway records remain pending rather than complete or not-applicable", () => {
  const plan = emptyPlan();
  plan.selected = ["bed-003"];
  plan.doorways["bed-003"] = chooseTransport({ doorwayWidth: 80 }, undefined);
  assert.equal(plan.optional["bed-003"]?.doorway, undefined);
  assert.equal(
    readiness(plan, "bed-003").steps.find((x) => x.id === "doorway")?.state,
    "pending",
  );
});
