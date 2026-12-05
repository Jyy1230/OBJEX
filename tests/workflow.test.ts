import test from "node:test";
import assert from "node:assert/strict";
import {
  spaceSteps,
  parseSpaceStep,
  spaceProgressStates,
  resumeSpaceStep,
  restoreSpaceDraft,
  stepError,
} from "../src/features/spatial/workflow";
import {
  writeSession,
  startFreshSession,
} from "../src/features/spatial/session";
const m = {
  width: 90,
  depth: 200,
  roomWidth: 220,
  roomDepth: 100,
  confirmed: false,
};
test("three-step progress follows only the valid prefix, with old access links mapped to Room", () => {
  assert.deepEqual(spaceSteps, ["equipment", "room", "results"]);
  assert.equal(parseSpaceStep("access"), "room");
  assert.deepEqual(spaceProgressStates("equipment", m), [
    "current",
    "upcoming",
    "upcoming",
  ]);
  assert.deepEqual(spaceProgressStates("room", m), [
    "complete",
    "current",
    "upcoming",
  ]);
  assert.deepEqual(spaceProgressStates("results", m), [
    "complete",
    "complete",
    "current",
  ]);
  assert.equal(resumeSpaceStep(m, "access"), "room");
  assert.equal(
    resumeSpaceStep({ ...m, width: undefined }, "results"),
    "equipment",
  );
  assert.equal(
    resumeSpaceStep({ ...m, roomWidth: undefined }, "results"),
    "room",
  );
  assert.equal(stepError("equipment", m), undefined);
  assert.match(stepError("room", { ...m, roomWidth: 10001 })!, /10,000/);
});
test("fresh drafts ignore saved measurements, navigation retains RAM values, explicit edit restores and reload resets", () => {
  startFreshSession();
  const saved = { ...m, mode: "advanced" as const };
  assert.notEqual(restoreSpaceDraft("bed-003", saved).width, 90);
  assert.equal(restoreSpaceDraft("bed-003", saved, true).width, 90);
  writeSession("ruang:fit-draft:v1:bed-003", m);
  assert.equal(restoreSpaceDraft("bed-003", saved).width, 90);
  startFreshSession();
  assert.notEqual(restoreSpaceDraft("bed-003", saved).width, 90);
});
