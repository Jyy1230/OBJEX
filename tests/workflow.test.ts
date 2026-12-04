import test from "node:test";
import assert from "node:assert/strict";
import {
  stepError,
  restoreSpaceDraft,
  spacePath,
  parseSpaceStep,
  parsePlanningView,
} from "../src/features/spatial/workflow";
import {
  blankAllowances,
  type SpatialMeasurements,
} from "../src/features/spatial/types";
import { assessPlanning, checkDoorway } from "../src/features/spatial/engine";
const valid = (): SpatialMeasurements => ({
  width: 90,
  depth: 200,
  confirmed: true,
  roomWidth: 180,
  roomDepth: 240,
  mode: "basic",
  orientation: "original",
});
test("steps validate their own required fields without requiring later data or inventing source information", () => {
  assert.equal(
    stepError("equipment", { width: 90, depth: 200, confirmed: true }),
    undefined,
  );
  assert.match(stepError("equipment", { width: 90, depth: 200 })!, /Confirm/);
  assert.match(
    stepError("equipment", { width: -1, depth: 200, confirmed: true })!,
    /width/,
  );
  assert.match(
    stepError("equipment", {
      width: 90,
      depth: 200,
      height: Infinity,
      confirmed: true,
    })!,
    /height/,
  );
  assert.match(stepError("room", { roomWidth: 0, roomDepth: 240 })!, /room/);
  assert.equal(
    stepError("room", { roomWidth: 180, roomDepth: 240 }),
    undefined,
  );
});
test("advanced step requires all four nonnegative allowances and explicit review; basic retains old allowances", () => {
  const m = {
    ...valid(),
    mode: "advanced" as const,
    allowances: blankAllowances(),
  };
  assert.match(stepError("access", m)!, /all four/);
  for (const side of ["left", "right", "front", "rear"] as const)
    m.allowances[side].value = 0;
  assert.match(stepError("access", m)!, /Review/);
  assert.equal(
    stepError("access", { ...m, allowancesConfirmed: true }),
    undefined,
  );
  m.allowances.left.value = -1;
  assert.match(
    stepError("access", { ...m, allowancesConfirmed: true })!,
    /all four/,
  );
  const before = structuredClone(m);
  assert.equal(stepError("access", { ...m, mode: "basic" }), undefined);
  assert.deepEqual(m, before);
});
test("guided results retain independent footprint, allowance and doorway calculations for both orientations", () => {
  const m = {
    ...valid(),
    mode: "advanced" as const,
    allowancesConfirmed: true,
    allowances: blankAllowances(),
  };
  m.allowances.left.value = 50;
  m.allowances.right.value = 50;
  m.allowances.front.value = 20;
  m.allowances.rear.value = 20;
  const r = assessPlanning(m),
    rotated = assessPlanning({ ...m, orientation: "rotated" });
  assert.equal(r.footprintFits, true);
  assert.equal(r.allowanceFits, false);
  assert.equal(r.requiredWidth, 190);
  assert.equal(r.unusedWidth, -10);
  assert.equal(rotated.requiredWidth, 240);
  assert.equal(rotated.unusedWidth, -60);
  assert.equal(
    checkDoorway({
      doorwayWidth: 80,
      transportWidth: 90,
      configuration: "assembled",
      confirmed: true,
    }).remaining,
    -10,
  );
});
test("legacy drafts survive step reloads without mutating saved records; malformed/storage failures preserve the saved plan", () => {
  const saved = valid(),
    before = structuredClone(saved);
  let text =
    '{"width":"95","roomWidth":"220","confirmed":"false","source":"Supplier sheet","allowances":{"left":{"value":35,"purpose":"Custom allowance"}}}';
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: () => text },
  });
  const m = restoreSpaceDraft("care-bed", saved);
  assert.equal(m.width, 95);
  assert.equal(m.roomWidth, 220);
  assert.equal(m.confirmed, false);
  assert.equal(m.source, "Supplier sheet");
  assert.equal(m.allowances?.left.value, 35);
  assert.deepEqual(saved, before);
  text = "not JSON";
  assert.equal(restoreSpaceDraft("care-bed", saved).width, 90);
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: () => {
        throw new Error("blocked");
      },
    },
  });
  assert.equal(restoreSpaceDraft("care-bed", saved).confirmed, true);
});
test("step and view URLs retain equipment context and reject unrecognised query states", () => {
  const u = new URL(
    spacePath("wheelchair", "results", "summary"),
    "https://example.test",
  );
  assert.equal(u.pathname, "/space-fit");
  assert.equal(u.searchParams.get("equipment"), "wheelchair");
  assert.equal(u.searchParams.get("step"), "results");
  assert.equal(u.searchParams.get("view"), "summary");
  assert.equal(parseSpaceStep("unknown"), "equipment");
  assert.equal(parsePlanningView("unknown"), "result");
});

test("progress is a valid sequential prefix, never future saved-data completion", async () => {
  const { spaceProgressStates, resumeSpaceStep } =
    await import("../src/features/spatial/workflow");
  const m = valid(),
    before = JSON.stringify(m);
  assert.deepEqual(spaceProgressStates("equipment", m), [
    "current",
    "upcoming",
    "upcoming",
    "upcoming",
  ]);
  assert.deepEqual(spaceProgressStates("room", m), [
    "complete",
    "current",
    "upcoming",
    "upcoming",
  ]);
  assert.deepEqual(spaceProgressStates("access", m), [
    "complete",
    "complete",
    "current",
    "upcoming",
  ]);
  assert.deepEqual(spaceProgressStates("results", m), [
    "complete",
    "complete",
    "complete",
    "current",
  ]);
  assert.deepEqual(
    spaceProgressStates("results", { ...m, roomWidth: undefined }),
    ["complete", "upcoming", "upcoming", "current"],
  );
  assert.equal(resumeSpaceStep(m, "access"), "access");
  assert.equal(
    resumeSpaceStep({ ...m, confirmed: false }, "results"),
    "equipment",
  );
  assert.equal(
    resumeSpaceStep({ ...m, roomDepth: undefined }, "results"),
    "room",
  );
  assert.equal(
    resumeSpaceStep(
      { ...m, mode: "advanced", allowances: blankAllowances() },
      "results",
    ),
    "access",
  );
  assert.equal(resumeSpaceStep({}, undefined), "equipment");
  assert.equal(resumeSpaceStep(m, undefined), "results");
  assert.equal(JSON.stringify(m), before);
});
