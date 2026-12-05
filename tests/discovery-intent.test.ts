import test from "node:test";
import assert from "node:assert/strict";
import {
  inferCategories,
  discoveryConflict,
} from "../src/features/ai/discovery-intent";
import { createAIService } from "../src/lib/ai/service";
import { systemPrompt } from "../src/lib/ai/context";
import type { AIResults } from "../src/features/ai/contracts";
const input = {
  consent: true,
  session: "12345678-1234-4123-8123-123456789abc",
  text: "I want a wheelchair for the bedroom",
  room: "Bedroom",
  discovery: {
    categories: ["Wheelchairs"],
    activity: "Moving around",
    terms: "Rent",
    budget: 200,
  },
};
const env = () => ({ AI_GATEWAY_API_KEY: "fake-test-key" });
const item = (equipmentId: string) => ({
  equipmentId,
  reason: "Review space.",
  considerations: [],
});
test("explicit equipment matching supports English, Malay and Chinese inputs and excludes negated categories", () => {
  for (const text of [
    "wheelchair",
    "kerusi roda",
    "需要轮椅",
    "not a hospital bed but a wheelchair",
  ])
    assert.deepEqual(inferCategories(text), ["Wheelchairs"]);
  assert.deepEqual(inferCategories("Wheelchair and commode chair"), [
    "Wheelchairs",
    "Commode Chairs",
  ]);
  assert.match(systemPrompt, /Respond in English only/);
});
test("room conflicts and category conflicts stop before any AI credits are spent", async () => {
  let calls = 0;
  const run = createAIService(async () => {
    calls++;
    return {};
  }, env);
  await assert.rejects(
    run("discover-equipment", { ...input, room: "Bathroom" }, "ip"),
    { code: "conflict" },
  );
  await assert.rejects(
    run(
      "discover-equipment",
      {
        ...input,
        discovery: { ...input.discovery, categories: ["Hospital Beds"] },
      },
      "ip",
    ),
    { code: "conflict" },
  );
  assert.equal(calls, 0);
  assert.equal(
    discoveryConflict("Move from bedroom to bathroom", "Bathroom"),
    "",
  );
});
test("provider sees only requested wheelchair candidates and structured constraints; unrelated and duplicate IDs are filtered", async () => {
  const run = createAIService(async (_a, _i, context) => {
    assert.deepEqual(
      context.catalogue?.map((c) => c.id),
      ["wc-001", "lew-01", "lew-02"],
    );
    assert.ok("budgetRM" in context && context.budgetRM === 200);
    assert.ok("terms" in context && context.terms === "Rent");
    assert.ok("room" in context && context.room === "Bedroom");
    return {
      recommendations: [
        item("bed-001"),
        item("wc-001"),
        item("cc-001"),
        item("wc-001"),
      ],
      confirm: [],
      questions: [],
    };
  }, env);
  const result = (await run("discover-equipment", input, "ip")) as {
    data: AIResults["discover-equipment"];
  };
  assert.deepEqual(
    result.data.recommendations.map((r) => r.equipmentId),
    ["wc-001"],
  );
});
test("only unrelated suggestions yields empty results, no substitute", async () => {
  const run = createAIService(
    async () => ({
      recommendations: [item("bed-001")],
      confirm: [],
      questions: [],
    }),
    env,
  );
  const result = (await run(
    "discover-equipment",
    { ...input, discovery: undefined },
    "ip",
  )) as { data: AIResults["discover-equipment"] };
  assert.deepEqual(result.data.recommendations, []);
});
