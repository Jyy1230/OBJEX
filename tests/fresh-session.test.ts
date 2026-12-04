import test from "node:test";
import assert from "node:assert/strict";
import {
  cleanObsoleteDrafts,
  readSession,
  writeSession,
  startFreshSession,
  sessionRevision,
} from "../src/features/spatial/session";
import {
  restoreSpaceDraft,
  resumeSpaceStep,
} from "../src/features/spatial/workflow";
import { emptyPlan, resetSavedPlan } from "../src/features/spatial/store";
test("temporary drafts survive internal navigation, isolate equipment and clear on explicit fresh start", () => {
  startFreshSession();
  const saved = {
    width: 75,
    depth: 105,
    roomWidth: 321,
    roomDepth: 456,
    confirmed: true,
  };
  const fresh = restoreSpaceDraft("wc-001", saved);
  assert.equal(fresh.width, 66);
  assert.equal(fresh.roomWidth, undefined);
  assert.equal(fresh.confirmed, false);
  assert.equal(resumeSpaceStep(fresh, "results"), "equipment");
  const active = { ...fresh, width: 67, confirmed: true, roomWidth: 200 };
  writeSession("ruang:fit-draft:v1:wc-001", active);
  assert.deepEqual(restoreSpaceDraft("wc-001", saved), active);
  assert.equal(restoreSpaceDraft("cc-001", saved).width, 47);
  assert.equal(restoreSpaceDraft("cc-001", saved).roomWidth, undefined);
  const epoch = sessionRevision();
  writeSession("discovery:consent", true);
  writeSession("room:wc-001:image", "temporary");
  startFreshSession();
  assert.equal(sessionRevision(), epoch + 1);
  assert.equal(readSession("discovery:consent"), undefined);
  assert.equal(readSession("room:wc-001:image"), undefined);
  assert.equal(restoreSpaceDraft("wc-001", saved).width, 66);
  assert.equal(restoreSpaceDraft("wc-001", saved, true).width, 75);
  assert.equal(restoreSpaceDraft("wc-001", saved, true).roomWidth, 321);
});
test("obsolete draft cleanup removes only named temporary keys, preserving plans, AI and unrelated data", () => {
  const records = new Map(
    [
      "ruang:plan:v1",
      "ruang:ai:v1",
      "other:app",
      "ruang:fit-draft:v1:wc-001",
      "ruang:doorway-draft:v1:cc-001",
      "ruang:comparison-draft:v1",
      "ruang:space-checkpoint:v1:wc-001",
    ].map((key) => [key, "untouched"]),
  );
  cleanObsoleteDrafts({
    get length() {
      return records.size;
    },
    key: (i) => [...records.keys()][i] ?? null,
    removeItem: (key) => {
      records.delete(key);
    },
  });
  assert.deepEqual(
    [...records.keys()],
    ["ruang:plan:v1", "ruang:ai:v1", "other:app"],
  );
  cleanObsoleteDrafts({
    get length(): number {
      throw new Error("blocked");
    },
    key: () => null,
    removeItem: () => {
      throw new Error("blocked");
    },
  });
});
test("saved-plan reset preserves custom definitions and measurements unless explicitly included", () => {
  const plan = emptyPlan();
  const id = "user-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
  plan.selected = ["wc-001", id];
  plan.preferred = "wc-001";
  plan.checklist = ["saved answer"];
  plan.customEquipment[id] = {
    id,
    name: "Own chair",
    category: "Wheelchairs",
    notes: "Keep me",
  };
  plan.measurements[id] = { width: 60, depth: 100, confirmed: true };
  plan.measurements["wc-001"] = { width: 66, depth: 100, confirmed: true };
  plan.doorways[id] = { doorwayWidth: 90 };
  const before = JSON.stringify(plan),
    reset = resetSavedPlan(plan);
  assert.deepEqual(reset.selected, []);
  assert.equal(reset.preferred, undefined);
  assert.deepEqual(reset.checklist, []);
  assert.deepEqual(reset.customEquipment, plan.customEquipment);
  assert.deepEqual(reset.measurements[id], plan.measurements[id]);
  assert.equal(reset.measurements["wc-001"], undefined);
  assert.deepEqual(reset.doorways[id], plan.doorways[id]);
  assert.deepEqual(resetSavedPlan(plan, true), emptyPlan());
  assert.equal(JSON.stringify(plan), before);
});
