import test from "node:test";
import assert from "node:assert/strict";
import {
  footprint,
  recordFootprint,
  checkedFootprint,
  fitStatus,
  spaceSentence,
} from "../src/features/spatial/footprint";
import { emptyPlan, migratePlan } from "../src/features/spatial/store";
import { planningFacts } from "../src/features/spatial/planning-facts";
import { summaryText } from "../src/features/spatial/report-data";
import { readiness } from "../src/features/spatial/readiness";
import { publicPlan, actions } from "../src/features/ai/contracts";
import { buildContext } from "../src/lib/ai/context";
import renders from "../src/features/spatial/top-views.json";
const m = {
  width: 90,
  depth: 200,
  roomWidth: 220,
  roomDepth: 100,
  confirmed: false,
  source: "Supplier research",
};
test("numeric inputs enable footprint calculation without inventing physical verification; both positions evaluated", () => {
  const r = footprint(m)!;
  assert.equal(r.orientation, "rotated");
  assert.equal(r.width, 200);
  assert.equal(r.depth, 90);
  assert.equal(r.unusedWidth, 20);
  assert.equal(r.unusedDepth, 10);
  assert.equal(r.footprintFits, true);
  const saved = recordFootprint(m);
  assert.equal(saved.confirmed, false);
  assert.equal(saved.source, m.source);
  assert.equal(fitStatus(saved), "Fits");
  assert.equal(fitStatus({ ...saved, width: 91 }), "Not checked yet");
  assert.equal(footprint({ ...m, width: NaN }), null);
  assert.equal(footprint({ ...m, depth: 10001 }), null);
  assert.equal(footprint({ ...m, roomWidth: 0 }), null);
  assert.equal(footprint({ ...m, height: undefined })?.footprintFits, true);
  const both = footprint({ ...m, roomWidth: 300, roomDepth: 300 })!;
  assert.equal(both.orientation, "original");
});
test("non-fit shortfalls are from one evaluated position; exact fit has zero remaining space", () => {
  const r = footprint({ ...m, roomWidth: 60, roomDepth: 90 })!;
  assert.equal(r.orientation, "original");
  assert.equal(r.unusedWidth, -30);
  assert.equal(r.unusedDepth, -110);
  assert.match(
    spaceSentence(r),
    /30 cm more width needed.*110 cm more length needed/,
  );
  assert.doesNotMatch(spaceSentence(r), /-30|remaining/);
  const exact = footprint({ ...m, roomWidth: 90, roomDepth: 200 })!;
  assert.equal(exact.unusedWidth, 0);
  assert.equal(exact.unusedDepth, 0);
  assert.match(spaceSentence(exact), /0 cm remaining/);
});
test("historical advanced/doorway records survive; no obsolete tasks or misleading current results", () => {
  const plan = emptyPlan();
  plan.selected = ["bed-003"];
  plan.measurements["bed-003"] = {
    ...m,
    mode: "advanced",
    allowances: {
      left: { value: 50, purpose: "Caregiver access" },
      right: { value: 50, purpose: "Walking space" },
      front: { value: 20, purpose: "Custom allowance" },
      rear: { value: 20, purpose: "Custom allowance" },
    },
    allowancesConfirmed: true,
  };
  plan.doorways["bed-003"] = {
    doorwayWidth: 60,
    transportWidth: 90,
    configuration: "assembled",
    confirmed: true,
  };
  plan.optional["bed-003"] = { doorway: "na" };
  const original = JSON.stringify(plan);
  assert.equal(checkedFootprint(plan.measurements["bed-003"]), null);
  assert.equal(readiness(plan, "bed-003").status, "Not checked yet");
  assert.equal(
    readiness(plan, "bed-003").steps.some((s) =>
      ["doorway", "allowances"].includes(s.id),
    ),
    false,
  );
  assert.equal(
    planningFacts(plan).issues.some((i) => /doorway|allowance/i.test(i.text)),
    false,
  );
  assert.doesNotMatch(
    summaryText(plan),
    /Doorway inputs|Selected allowances|steps handled/,
  );
  const next = recordFootprint(plan.measurements["bed-003"]);
  assert.deepEqual(next.allowances, plan.measurements["bed-003"].allowances);
  assert.equal(next.mode, "advanced");
  assert.equal(checkedFootprint(next)?.advanced, false);
  assert.equal(JSON.stringify(plan), original);
  assert.deepEqual(migratePlan(plan).doorways, plan.doorways);
});
test("comparison uses same room, independently evaluates both positions and never requires a model", () => {
  const plan = emptyPlan();
  plan.measurements["bed-003"] = { width: 90, depth: 200 };
  plan.measurements["bed-004"] = { width: 75, depth: 195 };
  const before = JSON.stringify(plan);
  const facts = planningFacts(plan, {
    comparisonIds: ["bed-003", "bed-004"],
    m: { roomWidth: 80, roomDepth: 200 },
  });
  assert.equal(facts.entries[0].space?.footprintFits, false);
  assert.equal(facts.entries[1].space?.footprintFits, true);
  assert.equal(facts.comparison?.preferred, "bed-004");
  assert.equal(JSON.stringify(plan), before);
});
test("AI facts and report preserve new check scope and sources through the public schema; six workflows remain", () => {
  const plan = emptyPlan();
  plan.selected = ["bed-003"];
  plan.measurements["bed-003"] = recordFootprint(m);
  const parsed = publicPlan(plan);
  assert.ok(parsed);
  assert.equal(parsed.measurements["bed-003"].confirmed, false);
  assert.equal(
    parsed.measurements["bed-003"].footprintCheck,
    plan.measurements["bed-003"].footprintCheck,
  );
  const facts = buildContext("summarise-report", {
    plan: parsed,
    consent: true,
    session: "focused-test-session",
  }).facts!;
  assert.equal(facts.entries[0].space?.footprintFits, true);
  assert.equal(facts.missing.length, 0);
  assert.match(summaryText(plan), /20 cm remaining in width/);
  assert.equal(actions.length, 6);
  assert.equal(Object.keys(renders).length, 12);
  for (const render of Object.values(renders)) {
    assert.ok(render.src.endsWith(".webp"));
    assert.ok(render.width > 0 && render.depth > 0);
  }
});
