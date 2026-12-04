import test from "node:test";
import assert from "node:assert/strict";
import {
  preparationPath,
  preparationIssueHref,
  preparationStepHref,
} from "../src/features/spatial/preparation-navigation";
import { planningFacts } from "../src/features/spatial/planning-facts";
import { emptyPlan } from "../src/features/spatial/store";
import { planningProgress } from "../src/features/spatial/readiness";
test("preparation issue links resolve the appropriate saved equipment context without changing engine facts", () => {
  const plan = emptyPlan();
  plan.selected = ["care-bed"];
  const before = JSON.stringify(plan),
    facts = planningFacts(plan);
  const physical = facts.issues.find((x) => x.id.endsWith(":physical"))!,
    delivery = facts.issues.find((x) => x.id.endsWith(":delivery"))!;
  const href = new URL(preparationIssueHref(physical), "https://ruang.test");
  assert.equal(href.searchParams.get("resume"), "true");
  assert.equal(href.hash, "#space-measurements");
  assert.equal(
    preparationIssueHref(delivery),
    "/my-plan?view=checklist&equipment=care-bed#step-delivery",
  );
  assert.match(preparationStepHref("care-bed", "floor"), /step=room/);
  assert.match(preparationStepHref("care-bed", "allowances"), /step=access/);
  assert.equal(
    preparationPath("equipment", "care-bed"),
    "/my-plan?view=equipment&equipment=care-bed",
  );
  assert.equal(JSON.stringify(plan), before);
});
test("shared preparation displays derive counts from existing automatic/manual/optional rules, independent of fit success", () => {
  const plan = emptyPlan();
  plan.selected = ["care-bed"];
  plan.measurements["care-bed"] = {
    width: 90,
    depth: 200,
    confirmed: true,
    roomWidth: 80,
    roomDepth: 100,
    mode: "basic",
  };
  const initial = planningProgress(plan);
  assert.equal(initial.entries[0].space?.footprintFits, false);
  assert.equal(initial.total, 8);
  assert.equal(initial.completed, 5);
  plan.preparation["care-bed"] = { delivery: true };
  assert.equal(planningProgress(plan).completed, 6);
  plan.optional["care-bed"] = { doorway: "na" };
  assert.equal(planningProgress(plan).completed, 7);
  plan.preparation["care-bed"].careTeam = true;
  assert.equal(planningProgress(plan).completed, 8);
  assert.equal(planningProgress(plan).entries[0].status, "Review required");
  assert.equal(planningProgress(emptyPlan()).total, 0);
});
