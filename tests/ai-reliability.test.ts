import test from "node:test";
import assert from "node:assert/strict";
import {
  validateAIOutput,
  safeLayoutText,
  recoverLayoutResponse,
} from "../src/features/ai/validation";
import { createAIService } from "../src/lib/ai/service";
import { manualOrientations } from "../src/features/ai/orientation-options";
import { safePlanning } from "../src/features/spatial/engine";
import { emptyPlan } from "../src/features/spatial/store";
const original = {
  orientation: "original",
  title: "Option 1: Original (0°)",
  recommendation: "Review your selected access space.",
  benefits: [],
  tradeoffs: [],
  measure: [],
};
const rotated = {
  ...original,
  orientation: "rotated",
  title: "Option 2: Rotate by 90 degrees",
};
const qualitative = {
  ...original,
  orientation: "qualitative",
  title: "Option 3: Review movable furniture",
};
test("schema-aware layout validation accepts orientation labels and option identifiers", () => {
  const result = validateAIOutput("recommend-layout", {
    options: [original, rotated, qualitative],
    limitations: ["Measurements still need review."],
  });
  assert.equal(result.options.length, 3);
  assert.equal(safeLayoutText("Option 2: Rotate 90°", "rotated"), true);
  assert.equal(
    safeLayoutText("Original orientation (0 degrees)", "original"),
    true,
  );
});
test("fabricated dimensions, coordinates, unsafe guarantees and invalid orientations are rejected; valid optional results survive", () => {
  for (const bad of [
    { ...rotated, recommendation: "Required width is 190 cm" },
    { ...rotated, orientation: "diagonal" },
    { ...rotated, x: 10, y: 20 },
    { ...rotated, recommendation: "This layout is medically safe" },
    { ...rotated, title: "Original (0°)" },
    { ...rotated, recommendation: "Widen the doorway" },
  ]) {
    const result = validateAIOutput("recommend-layout", {
      options: [original, bad],
      limitations: [],
    });
    assert.equal(result.options.length, 1);
    assert.match(result.limitations.join(" "), /omitted/);
  }
  assert.throws(
    () =>
      validateAIOutput("recommend-layout", {
        options: [
          { ...rotated, recommendation: "The bed is ninety centimetres wide" },
        ],
        limitations: [],
      }),
    undefined,
  );
});
test("all-invalid layouts and malformed envelopes produce distinct diagnostics", () => {
  assert.throws(() => validateAIOutput("recommend-layout", { bad: "value" }), {
    code: "schema",
  });
  assert.throws(
    () =>
      validateAIOutput("recommend-layout", {
        options: [{ ...original, orientation: "north" }],
        limitations: [],
      }),
    { code: "output" },
  );
  assert.throws(
    () =>
      validateAIOutput("recommend-layout", { options: [], limitations: [] }),
    { code: "schema" },
  );
});
test("SDK structured failure can recover only validated bounded layout JSON, without retry", () => {
  const e = {
    name: "AI_NoObjectGeneratedError",
    text: JSON.stringify({
      options: [original, { ...rotated, orientation: "north" }],
      limitations: [],
    }),
  };
  assert.equal(recoverLayoutResponse(e).options.length, 1);
  assert.throws(() => recoverLayoutResponse({ ...e, text: "invalid JSON" }), {
    code: "schema",
  });
  assert.throws(() =>
    recoverLayoutResponse({ name: "ProviderError", text: e.text }),
  );
});
test("manual fallback uses actual original/rotated engine results and cannot infer missing measurements", () => {
  const m = {
    width: 90,
    depth: 200,
    confirmed: true,
    roomWidth: 180,
    roomDepth: 280,
    mode: "advanced" as const,
    allowancesConfirmed: true,
    allowances: {
      left: { value: 60, purpose: "Caregiver access" },
      right: { value: 60, purpose: "Caregiver access" },
      front: { value: 20, purpose: "Walking space" },
      rear: { value: 20, purpose: "Walking space" },
    },
  };
  const before = structuredClone(m);
  const results = manualOrientations.map((o) =>
    safePlanning({
      ...m,
      orientation: o.orientation === "qualitative" ? "original" : o.orientation,
    }),
  );
  assert.equal(results[0]?.footprintFits, true);
  assert.equal(results[0]?.allowanceFits, false);
  assert.equal(results[0]?.requiredWidth, 210);
  assert.equal(results[0]?.requiredDepth, 240);
  assert.equal(results[0]?.unusedWidth, -30);
  assert.equal(results[1]?.requiredWidth, 240);
  assert.equal(safePlanning({}), null);
  assert.deepEqual(m, before);
});
test("practical advice rejects structural modification defaults and clinical allowance claims", () => {
  const base = {
    headline: "Review your measurements",
    findings: [],
    nextSteps: ["Recheck actual transport dimensions with the supplier."],
    verify: [],
  };
  assert.ok(validateAIOutput("spatial-advice", base));
  for (const text of [
    "Explore options to widen the doorway",
    "Remove the wall",
    "Medically required clearance is available",
  ])
    assert.throws(
      () => validateAIOutput("spatial-advice", { ...base, nextSteps: [text] }),
      { code: "output" },
    );
});
test("room observations reject invented dimensions and invalid schema; incomplete visual observations remain tentative", () => {
  const room = {
    description: "The room appears blurred.",
    observations: [],
    concerns: [],
    measure: ["Measure the clear doorway opening."],
    preparation: [],
    limitations: ["Furniture details cannot be established from this image."],
  };
  assert.ok(validateAIOutput("analyse-room", room));
  assert.throws(
    () =>
      validateAIOutput("analyse-room", {
        ...room,
        observations: ["The room is 300 cm wide."],
      }),
    { code: "output" },
  );
  assert.throws(
    () => validateAIOutput("analyse-room", { description: "A room" }),
    { code: "schema" },
  );
});
test("service allows numbered layouts while retaining server calculations, key/timeout controls and safe diagnostics", async () => {
  const plan = emptyPlan();
  const raw = {
    session: "11111111-1111-4111-8111-111111111111",
    consent: true,
    plan,
  };
  const run = createAIService(
    async () => ({ options: [original, rotated], limitations: [] }),
    () => ({ AI_GATEWAY_API_KEY: "test" }),
  );
  const result = (await run("recommend-layout", raw, "ip")) as {
    data: { options: unknown[] };
  };
  assert.equal(result.data.options.length, 2);
  await assert.rejects(
    createAIService(
      async () => ({ bad: true }),
      () => ({ AI_GATEWAY_API_KEY: "test" }),
    )("recommend-layout", raw, "ip"),
    { code: "schema" },
  );
});

test("qualitative visible counts and advice orientation labels are not mistaken for fabricated lengths", () => {
  const room = {
    description: "A room with 2 visible chairs.",
    observations: [],
    concerns: [],
    measure: [],
    preparation: [],
    limitations: ["No calibrated measurements."],
  };
  assert.ok(validateAIOutput("analyse-room", room));
  assert.ok(
    validateAIOutput("spatial-advice", {
      headline: "Review Option 2 (90°)",
      findings: [],
      nextSteps: [],
      verify: [],
    }),
  );
});

test("vision context isolates visual analysis from known geometry and fit outcomes", async () => {
  const { buildContext } = await import("../src/lib/ai/context");
  const plan = emptyPlan();
  plan.measurements["care-bed"] = {
    width: 90,
    depth: 200,
    roomWidth: 180,
    roomDepth: 280,
    confirmed: true,
  };
  const context = buildContext("analyse-room", {
    session: "11111111-1111-4111-8111-111111111111",
    consent: true,
    plan,
    room: "Bedroom",
    equipmentId: "care-bed",
  });
  assert.equal("space" in context, false);
  assert.equal("measurements" in context, false);
  assert.equal("doorway" in context, false);
  assert.equal("planningIntent" in context, true);
});
test("captured visual fit assumptions and optional layout claims are removed without losing observations or orientations", () => {
  const room = validateAIOutput("analyse-room", {
    description: "A bedroom with a bedside table.",
    observations: ["A table appears beside the bed."],
    concerns: ["The doorway is too narrow for required clearances."],
    measure: ["Measure the doorway."],
    preparation: [],
    limitations: [],
  });
  assert.equal(room.observations.length, 1);
  assert.equal(room.concerns.length, 0);
  assert.match(room.limitations.join(), /Non-visual fit claims/);
  const layout = validateAIOutput("recommend-layout", {
    options: [
      {
        orientation: "rotated",
        title: "Rotate 90 degrees",
        recommendation: "Review this orientation.",
        benefits: [],
        tradeoffs: [
          "Requires more room depth, potentially conflicting with furniture.",
          "Review movable furniture.",
        ],
        measure: [],
      },
    ],
    limitations: [],
  });
  assert.deepEqual(layout.options[0].tradeoffs, ["Review movable furniture."]);
});
