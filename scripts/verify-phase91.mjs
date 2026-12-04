import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://localhost:3000";
const artifacts = process.env.RUANG_TEST_ARTIFACT_DIR;
const plan = {
  version: 2,
  selected: ["wheelchair"],
  measurements: {
    wheelchair: {
      width: 65,
      depth: 105,
      roomWidth: 150,
      roomDepth: 160,
      confirmed: true,
      mode: "basic",
      orientation: "original",
    },
  },
  doorways: {
    wheelchair: {
      doorwayWidth: 60,
      transportWidth: 65,
      configuration: "assembled",
      confirmed: true,
    },
  },
  customEquipment: {},
  preparation: {},
  optional: {},
  checklist: [],
};
const browser = await chromium.launch({
  executablePath: process.env.RUANG_CHROMIUM_PATH ?? "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const result = { widths: [], requests: [], browserErrors: [] };
try {
  if (artifacts) await mkdir(artifacts, { recursive: true });
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  p.on("pageerror", (e) => result.browserErrors.push(e.message));
  await p.addInitScript((plan) => {
    if (!localStorage.getItem("ruang:plan:v1"))
      localStorage.setItem("ruang:plan:v1", JSON.stringify(plan));
  }, plan);
  let fail = false;
  await p.route("**/api/ai/*", (r) => {
    const action = r.request().url().split("/").pop();
    result.requests.push(action);
    if (fail)
      return r.fulfill({
        status: 503,
        json: {
          code: "output",
          error: "AI output could not be validated. Continue manually.",
        },
      });
    const data =
      action === "spatial-advice"
        ? {
            headline: "Review your delivery arrangements.",
            findings: ["Doorway shortfall: 5 cm."],
            nextSteps: [
              "Recheck the opening with your supplier.",
              "Remove the wall.",
            ],
            verify: ["Confirm the complete delivery route."],
          }
        : action === "recommend-layout"
          ? {
              options: [
                {
                  orientation: "rotated",
                  title: "Rotate 90°",
                  recommendation: "Compare the calculated orientation.",
                  benefits: ["Sufficient clearance for movement."],
                  tradeoffs: [
                    "Requires more depth than width in this orientation.",
                  ],
                  measure: ["Discuss the delivery route."],
                },
              ],
              limitations: [],
            }
          : {
              overview: "Review the recorded plan with your supplier.",
              findings: ["Transportation configuration is missing."],
              issues: [],
              steps: ["Discuss the delivery route."],
              supplierQuestions: ["Confirm handling arrangements."],
              careTeamQuestions: ["Discuss equipment suitability."],
              missing: ["Transportation configuration"],
            };
    return r.fulfill({
      json: { data, source: "live-ai", model: "test-fixture" },
    });
  });
  await p.goto(base + "/space-fit?equipment=wheelchair");
  let panel = p
    .locator("details.ai-panel")
    .filter({ has: p.getByText("AI Planning Insights", { exact: true }) });
  await panel.locator(":scope > summary").click();
  await panel.getByRole("checkbox").check();
  const before = await p.evaluate(() => localStorage.getItem("ruang:plan:v1"));
  await panel
    .getByRole("button", { name: "Get AI insights", exact: true })
    .click();
  await panel
    .getByRole("heading", { name: "Review your delivery arrangements." })
    .waitFor();
  await panel.getByText("Calculated planning facts", { exact: true }).click();
  await panel.getByText("85 / 55 cm", { exact: true }).waitFor();
  await panel.getByText("5 cm", { exact: true }).waitFor();
  assert.equal(
    await panel.getByText("Remove the wall.", { exact: true }).count(),
    0,
  );
  await panel
    .getByRole("button", { name: "Suggest layout alternatives" })
    .click();
  const card = panel.locator("article.orientation-option").filter({
    has: p.getByRole("heading", { name: "Rotate 90°", exact: true }),
  });
  await card.waitFor();
  await card.getByText("Required: 105 × 65 cm", { exact: true }).waitFor();
  assert.equal(
    await p
      .getByText("Sufficient clearance for movement.", { exact: true })
      .count(),
    0,
  );
  assert.equal(
    await p
      .getByText("Requires more depth than width in this orientation.", {
        exact: true,
      })
      .count(),
    0,
  );
  await card.getByRole("button", { name: "Preview this orientation" }).click();
  assert.equal(
    await p.evaluate(() => localStorage.getItem("ruang:plan:v1")),
    before,
  );
  if (artifacts) {
    await card.scrollIntoViewIfNeeded();
    await p.mouse.move(1, 1);
    await p.screenshot({ path: artifacts + "/layout-option-390.png" });
  }
  p.once("dialog", (d) => d.accept());
  await card
    .getByRole("button", { name: "Apply orientation", exact: true })
    .click();
  assert.equal(
    await p.evaluate(() => localStorage.getItem("ruang:plan:v1")),
    before,
  );
  result.previewAndApplyDoNotSave = true;
  for (const width of [320, 375, 390, 414, 430, 768, 1280]) {
    await p.setViewportSize({ width, height: 844 });
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      ),
      false,
    );
    const journey = p.getByRole("navigation", {
      name: "Optional planning journey",
    });
    assert.equal(await journey.getByRole("link").count(), 4);
    for (const a of await journey.getByRole("link").all())
      assert.ok((await a.boundingBox()).height >= 44);
    result.widths.push(width);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  if (artifacts)
    await p.screenshot({ path: artifacts + "/layout-390.png", fullPage: true });
  // Unsaved measurements are reset to the original synthetic plan by a fresh page load.
  await p.goto(base + "/doorway?equipment=wheelchair");
  assert.equal(
    await p.locator('.planning-links a[href*="/doorway"]').count(),
    0,
  );
  await p
    .getByRole("button", { name: "Save doorway check", exact: true })
    .click();
  await p.getByRole("link", { name: "Review My Plan", exact: true }).click();
  await p.getByRole("heading", { name: "My Plan", exact: true }).waitFor();
  await p
    .getByText(
      /Everyday wheelchair: the confirmed transport width and extra allowance exceed the doorway by 5 cm\./,
    )
    .first()
    .waitFor();
  const summary = p.getByRole("region", { name: "AI preparation summary" });
  await summary.getByRole("checkbox").check();
  await summary
    .getByRole("button", { name: "Generate AI Summary", exact: true })
    .click();
  await summary
    .getByText("Review the recorded plan with your supplier.", { exact: true })
    .first()
    .waitFor();
  assert.equal(
    await summary
      .getByText("Transportation configuration is missing.", { exact: true })
      .count(),
    0,
  );
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem("ruang:ai:v1") ?? "{}").summary,
    ),
    undefined,
  );
  await summary
    .getByRole("button", { name: "Save AI summary locally" })
    .click();
  assert.ok(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem("ruang:ai:v1")).summary,
    ),
  );
  await summary
    .getByText("Saved facts & missing information", { exact: true })
    .click();
  await summary
    .getByText("Fully assembled · confirmed", { exact: true })
    .first()
    .waitFor();
  if (artifacts)
    await p.screenshot({ path: artifacts + "/plan-390.png", fullPage: true });
  await p.evaluate(() => {
    const p = JSON.parse(localStorage.getItem("ruang:plan:v1"));
    p.doorways.wheelchair.doorwayWidth = 61;
    localStorage.setItem("ruang:plan:v1", JSON.stringify(p));
  });
  await p.reload();
  await p
    .getByText("View previous AI summary — outdated", { exact: true })
    .waitFor();
  assert.equal(
    await p
      .getByText("Review the recorded plan with your supplier.", {
        exact: true,
      })
      .isVisible(),
    false,
  );
  result.summaryExplicitSaveAndStale = true;
  await p.goto(base + "/space-fit?equipment=wheelchair");
  panel = p
    .locator("details.ai-panel")
    .filter({ has: p.getByText("AI Planning Insights", { exact: true }) });
  await panel.locator(":scope > summary").click();
  await panel.getByRole("checkbox").check();
  fail = true;
  await panel
    .getByRole("button", { name: "Get AI insights", exact: true })
    .click();
  await panel
    .getByRole("heading", {
      name: "Manual planning fallback · Not AI-generated",
    })
    .waitFor();
  result.fallbackVisible = true;
  await p.goto(base);
  await p.locator("details.ai-discovery-entry").waitFor();
  if (artifacts)
    await p.screenshot({ path: artifacts + "/home-390.png", fullPage: true });
  assert.deepEqual(result.browserErrors, []);
  console.log(JSON.stringify(result));
} finally {
  await browser.close();
  if (artifacts)
    await writeFile(
      artifacts + "/phase91-browser.json",
      JSON.stringify(result, null, 2),
    );
}
