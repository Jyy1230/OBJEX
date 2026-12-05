import test from "node:test";
import assert from "node:assert/strict";
import { navigationSection } from "../src/config/navigation-context";

test("main destinations and equipment detail routes select the matching section", () => {
  assert.equal(navigationSection("/"), "/");
  assert.equal(
    navigationSection("/equipment/wc-001", "/my-plan"),
    "/equipment",
  );
  assert.equal(navigationSection("/my-plan", "/equipment"), "/my-plan");
  assert.equal(navigationSection("/report", "/equipment"), "/my-plan");
});
test("AR routes select AR; checks and comparison stay in Equipment", () => {
  for (const path of [
    "/space-fit",
    "/compare",
    "/doorway",
    "/preview",
    "/import",
  ]) {
    const expected = ["/import", "/preview"].includes(path) ? "/import" : "/equipment";
    assert.equal(navigationSection(path), expected);
    for (const origin of ["/", "/equipment", "/my-plan"] as const)
      assert.equal(
        navigationSection(path, origin),
        path === "/doorway" ? origin : expected,
      );
  }
});
