import test from "node:test";
import { discoverySituationOutput } from "../src/features/ai/contracts";
import assert from "node:assert/strict";
import { finderResults } from "../src/features/ai/finder-results";
import { validateAIOutput } from "../src/features/ai/validation";
import { createAIService } from "../src/lib/ai/service";
import { instructions } from "../src/lib/ai/context";
const description =
  "My elderly mother is coming home from the hospital soon. She has difficulty getting out of bed and moving around independently. I want to prepare a comfortable space for her but I'm not sure what equipment to look for.";
const answer = {
  goal: "Explore equipment options for your mother's return home and daily movement.",
  categories: [
    {
      category: "Hospital Beds",
      bullets: [
        "Explore adjustable bed options when reviewing support for getting up.",
        "Compare product dimensions with the available space in the bedroom.",
      ],
    },
    {
      category: "Walking Aids",
      bullets: [
        "Explore mobility options to discuss with your supplier and care team.",
      ],
    },
  ],
  nextStep:
    "Explore product options and check your available space using confirmed measurements.",
  recommendations: [],
  confirm: [],
  questions: [],
};
test("situation mode sends the complete description and all active categories without keyword gating or fabricated preferences", async () => {
  let calls = 0;
  const run = createAIService(
    async (action, input, context) => {
      calls++;
      assert.equal(action, "discover-equipment");
      assert.equal(
        input.text,
        description + " I prefer to rent within RM200 per month.",
      );
      assert.equal(input.discovery, undefined);
      assert.equal(input.room, undefined);
      assert.equal(context.requestedCategories?.length, 0);
      assert.equal(new Set(context.catalogue?.map((x) => x.category)).size, 6);
      assert.equal(context.room, undefined);
      assert.equal(context.terms, undefined);
      assert.equal(context.budgetRM, undefined);
      return answer;
    },
    () => ({ AI_GATEWAY_API_KEY: "fixture-only" }),
  );
  const result = (await run(
    "discover-equipment",
    {
      consent: true,
      session: "11111111-1111-4111-8111-111111111111",
      text: description + " I prefer to rent within RM200 per month.",
      discoveryMode: "situation",
    },
    "fixture-ip",
  )) as { data: typeof answer };
  assert.equal(calls, 1);
  assert.deepEqual(
    result.data.categories.map((x) => x.category),
    ["Hospital Beds", "Walking Aids"],
  );
  assert.match(
    instructions["discover-equipment"],
    /Do not merely echo keywords/,
  );
});
test("category presentation deduplicates, caps concise bullets and supports validated legacy responses", () => {
  const result = finderResults(
    validateAIOutput("discover-equipment", {
      ...answer,
      categories: [
        ...answer.categories,
        {
          category: "Hospital Beds",
          bullets: ["Another consideration about the equipment."],
        },
      ],
    }),
  );
  assert.equal(result.categories.length, 2);
  assert.equal(result.categories[0].bullets.length, 2);
  for (const category of result.categories)
    for (const bullet of category.bullets)
      assert.ok(bullet.split(/\s+/).length <= 15);
  const legacy = finderResults(
    validateAIOutput("discover-equipment", {
      recommendations: [
        {
          equipmentId: "wc-001",
          reason: "Explore movement options for use at home.",
          considerations: [
            "Check the product dimensions against your available space.",
          ],
        },
        {
          equipmentId: "lew-01",
          reason: "Another wheelchair option.",
          considerations: [],
        },
      ],
      confirm: [],
      questions: [],
    }),
  );
  assert.equal(legacy.categories.length, 1);
  assert.equal(legacy.categories[0].category, "Wheelchairs");
});
test("incomplete category responses remain empty rather than filling a quota; invalid and unsafe output is rejected", () => {
  assert.deepEqual(finderResults({ ...answer, categories: [] }).categories, []);
  assert.equal(
    finderResults(
      validateAIOutput("discover-equipment", {
        recommendations: [],
        confirm: [],
        questions: [],
      }),
    ).categories.length,
    0,
  );
  assert.throws(
    () =>
      validateAIOutput("discover-equipment", {
        ...answer,
        categories: [
          { category: "Made-up category", bullets: ["Invented equipment."] },
        ],
      }),
    { code: "schema" },
  );
  assert.throws(
    () =>
      validateAIOutput("discover-equipment", {
        ...answer,
        goal: "The room is safe.",
      }),
    { code: "output" },
  );
  assert.throws(
    () =>
      validateAIOutput("discover-equipment", {
        ...answer,
        categories: [
          { category: "Walking Aids", bullets: ["This will prevent falls."] },
        ],
      }),
    { code: "output" },
  );
});

test("live situation generation requires goal, categories and next step", () => {
  assert.equal(discoverySituationOutput.safeParse(answer).success, true);
  assert.equal(
    discoverySituationOutput.safeParse({
      recommendations: [],
      confirm: [],
      questions: [],
    }).success,
    false,
  );
});

test("category guidance cannot claim measured room fit", () => {
  assert.throws(
    () =>
      validateAIOutput("discover-equipment", {
        ...answer,
        categories: [
          {
            category: "Hospital Beds",
            bullets: ["The bed will fit the bedroom."],
          },
        ],
      }),
    { code: "output" },
  );
});
