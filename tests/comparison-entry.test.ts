import test from "node:test";
import assert from "node:assert/strict";
import {
  comparisonEntry,
  type ComparisonDraft,
} from "../src/features/spatial/comparison-entry";
import { emptyPlan } from "../src/features/spatial/store";
const draft: ComparisonDraft = {
  category: "Walking Aids",
  left: "wf-001",
  right: "walking-frame",
  room: { roomWidth: 180, roomDepth: 240 },
  sizes: {},
};
test("bed and wheelchair entry categories override an incompatible walking-aid draft", () => {
  const p = emptyPlan();
  assert.deepEqual(comparisonEntry(p, "bed-003", draft), {
    category: "Hospital Beds",
    left: "bed-003",
    right: "",
  });
  assert.deepEqual(comparisonEntry(p, "wc-001", draft), {
    category: "Wheelchairs",
    left: "wc-001",
    right: "",
  });
  assert.equal(draft.room.roomWidth, 180);
});
test("compatible scoped selections and standalone category choice remain available without duplicate options", () => {
  const p = emptyPlan();
  const initial = comparisonEntry(p, "wf-001", draft);
  assert.equal(initial.category, "Walking Aids");
  assert.equal(initial.left, "wf-001");
  assert.equal(comparisonEntry(p, "", draft).category, "Walking Aids");
  assert.equal(
    comparisonEntry(p, "wf-001", { ...draft, right: "wf-001" }).right,
    "",
  );
});
test("custom equipment entry uses its own saved category and never changes saved facts", () => {
  const p = emptyPlan(),
    id = "user-11111111-1111-4111-8111-111111111111";
  p.customEquipment[id] = { id, name: "My bed", category: "Hospital Beds" };
  const before = JSON.stringify(p);
  assert.equal(comparisonEntry(p, id, draft).category, "Hospital Beds");
  assert.equal(comparisonEntry(p, id, draft).left, id);
  assert.equal(JSON.stringify(p), before);
});
