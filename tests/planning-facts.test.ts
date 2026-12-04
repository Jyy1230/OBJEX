import test from "node:test";
import assert from "node:assert/strict";
import { emptyPlan } from "../src/features/spatial/store";
import {
  planningFacts,
  missingInformation,
} from "../src/features/spatial/planning-facts";
import { buildContext } from "../src/lib/ai/context";
import {
  validateAIOutput,
  recoverAIResponse,
} from "../src/features/ai/validation";
function wheelchair() {
  const p = emptyPlan();
  p.selected = ["wheelchair"];
  p.measurements.wheelchair = {
    width: 65,
    depth: 105,
    roomWidth: 150,
    roomDepth: 160,
    confirmed: true,
    mode: "basic",
    orientation: "original",
  };
  p.doorways.wheelchair = {
    doorwayWidth: 60,
    transportWidth: 65,
    configuration: "assembled",
    confirmed: true,
  };
  return p;
}
test("wheelchair regression retains engine facts and confirmed assembled configuration without mutation", () => {
  const p = wheelchair(),
    before = structuredClone(p),
    f = planningFacts(p),
    e = f.entries[0];
  assert.equal(e.space?.footprintFits, true);
  assert.equal(e.space.unusedWidth, 85);
  assert.equal(e.space.unusedDepth, 55);
  assert.equal(e.doorway.state, "Width does not fit");
  assert.equal(e.doorway.shortfall, 5);
  assert.deepEqual(e.fields.transportConfiguration, {
    label: "Transportation configuration",
    required: true,
    state: "confirmed",
    value: "Fully assembled",
  });
  assert.ok(
    !missingInformation(f).some((s) =>
      /configur|doorway|transport width/i.test(s),
    ),
  );
  const c = buildContext("summarise-report", {
    session: "11111111-1111-4111-8111-111111111111",
    consent: true,
    plan: p,
  });
  assert.equal(c.facts?.entries[0].doorway.configuration, "Fully assembled");
  assert.deepEqual(p, before);
});
test("recorded fields distinguish unknown, missing, unconfirmed, completed and not-applicable", () => {
  const p = wheelchair();
  p.measurements.wheelchair.confirmed = false;
  p.doorways.wheelchair.confirmed = false;
  p.preparation.wheelchair = { delivery: true };
  let e = planningFacts(p).entries[0];
  assert.equal(e.fields.width.state, "unconfirmed");
  assert.equal(e.fields.height.state, "unknown");
  assert.equal(e.fields.delivery.state, "completed");
  assert.equal(e.fields.transportConfiguration.state, "unconfirmed");
  delete p.measurements.wheelchair.roomWidth;
  e = planningFacts(p).entries[0];
  assert.equal(e.fields.roomWidth.state, "missing");
  p.optional.wheelchair = { doorway: "na", allowances: "na" };
  e = planningFacts(p).entries[0];
  assert.equal(e.fields.transportConfiguration.state, "not-applicable");
  assert.equal(e.fields.leftAllowance.state, "not-applicable");
  assert.ok(!e.missing.some((f) => f.key === "transportConfiguration"));
});
test("advisor omits optional numeric/structural/safety claims but preserves useful sibling guidance", () => {
  const result = validateAIOutput("spatial-advice", {
    headline: "Review the recorded planning results.",
    findings: ["There is 5 cm shortfall.", "The equipment is safe."],
    nextSteps: [
      "Recheck the actual opening with your supplier.",
      "Widen the doorway.",
    ],
    verify: ["Confirm the full delivery route."],
  });
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.nextSteps, [
    "Recheck the actual opening with your supplier.",
  ]);
  assert.throws(
    () =>
      validateAIOutput("spatial-advice", {
        headline: "5 cm",
        findings: [],
        nextSteps: ["Remove the wall."],
        verify: [],
      }),
    { code: "output" },
  );
  assert.throws(
    () => validateAIOutput("spatial-advice", { headline: "hello" }),
    { code: "schema" },
  );
});
test("summary missing lists are application-owned and prose cannot reclassify confirmed fields", () => {
  const result = validateAIOutput("summarise-report", {
    overview: "Review the plan with your supplier.",
    findings: ["Transportation configuration is missing."],
    issues: [],
    steps: ["Discuss the full route."],
    supplierQuestions: [],
    careTeamQuestions: [],
    missing: ["Transportation configuration"],
  });
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.missing, []);
  assert.equal(result.steps.length, 1);
});
test("layout removes contradictory dimension, manoeuvring and doorway commentary; rotation does not change transport", () => {
  const r = validateAIOutput("recommend-layout", {
    options: [
      {
        orientation: "rotated",
        title: "Rotate 90°",
        recommendation: "Compare this calculated orientation.",
        benefits: [
          "Sufficient clearance for movement.",
          "This equipment is safe to use.",
        ],
        tradeoffs: [
          "Requires more depth than width in this orientation.",
          "Rotation resolves the doorway restriction.",
        ],
        measure: ["Review actual transport arrangements."],
      },
    ],
    limitations: [],
  });
  assert.deepEqual(r.options[0].benefits, []);
  assert.deepEqual(r.options[0].tradeoffs, []);
  assert.equal(r.options[0].measure.length, 1);
  const p = wheelchair();
  p.measurements.wheelchair.orientation = "rotated";
  const e = planningFacts(p).entries[0];
  assert.equal(e.space?.width, 105);
  assert.equal(e.space?.depth, 65);
  assert.equal(e.doorway.shortfall, 5);
});
test("bounded SDK JSON recovery applies the same validation without a second request", () => {
  const r = recoverAIResponse("spatial-advice", {
    name: "AI_NoObjectGeneratedError",
    text: JSON.stringify({
      headline: "Review your plan.",
      findings: ["Shortfall 5 cm."],
      nextSteps: ["Check the full route."],
      verify: [],
    }),
  });
  assert.equal(r.findings.length, 0);
  assert.equal(r.nextSteps.length, 1);
  assert.throws(() =>
    recoverAIResponse("spatial-advice", {
      name: "AI_NoObjectGeneratedError",
      text: "x".repeat(20001),
    }),
  );
});

test("captured production rotation-as-doorway suggestion is omitted without discarding the valid orientation", () => {
  const r = validateAIOutput("recommend-layout", {
    options: [
      {
        orientation: "rotated",
        title: "Everyday wheelchair rotated 90 degrees",
        recommendation:
          "Rotating the wheelchair may allow it to fit through the doorway, but review is needed.",
        benefits: ["Can offer different spatial dynamics within the room."],
        tradeoffs: [
          "The wheelchair's transport width when rotated must be confirmed to fit the doorway.",
        ],
        measure: [],
      },
    ],
    limitations: [],
  });
  assert.equal(r.options.length, 1);
  assert.equal(r.options[0].recommendation, "");
  assert.deepEqual(r.options[0].tradeoffs, []);
  assert.equal(r.options[0].benefits.length, 1);
  assert.match(r.limitations.join(" "), /omitted/);
});
