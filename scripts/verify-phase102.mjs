import { openSavedFixture } from "./saved-plan-fixture.mjs";
import assert from "node:assert/strict";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://localhost:3000",
  dir = process.env.RUANG_TEST_ARTIFACT_DIR;
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const report = { calls: [], errors: [], widths: [] };
try {
  if (dir) await mkdir(dir, { recursive: true });
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  p.on("pageerror", (e) => report.errors.push(e.message));
  let fail = false;
  await p.route("**/api/ai/*", (r) => {
    const action = r.request().url().split("/").pop();
    report.calls.push(action);
    if (fail)
      return r.fulfill({
        status: 503,
        json: {
          code: "credits",
          error: "AI is unavailable. Continue manually.",
        },
      });
    return r.fulfill({
      json: {
        source: "live-ai",
        model: "browser-fixture",
        data:
          action === "spatial-advice"
            ? {
                headline: "Review access space and delivery arrangements.",
                findings: ["Shortfall 10 cm."],
                nextSteps: [
                  "Review your room measurements.",
                  "Confirm the actual delivery route.",
                  "Discuss arrangements with your supplier.",
                ],
                verify: ["Confirm supplier information."],
              }
            : {
                options: [
                  {
                    orientation: "original",
                    title: "Original orientation",
                    recommendation: "Review your selected access space.",
                    benefits: [],
                    tradeoffs: ["Sufficient clearance for movement."],
                    measure: [],
                  },
                  {
                    orientation: "rotated",
                    title: "Rotated orientation",
                    recommendation: "Compare the calculated orientation.",
                    benefits: [],
                    tradeoffs: ["Requires more depth than width."],
                    measure: [],
                  },
                ],
                limitations: [],
              },
      },
    });
  });
  await openSavedFixture(p, base + "/space-fit?equipment=care-bed");
  await p
    .getByRole("heading", { name: "Equipment size", exact: true })
    .waitFor();
  assert.equal(
    await p.getByLabel("Available floor width (cm)", { exact: true }).count(),
    0,
  );
  await p.getByLabel("Equipment width (cm)", { exact: true }).fill("90");
  await p.getByLabel("Equipment depth (cm)", { exact: true }).fill("200");
  await p
    .getByLabel("Measurement source", { exact: true })
    .fill("Synthetic supplier sheet");
  await p.getByRole("button", { name: "Continue to room size" }).click();
  await p.locator("#main [role=alert]").first().waitFor();
  await p
    .getByLabel("I confirmed the physical equipment width and depth", {
      exact: false,
    })
    .check();
  await p.getByRole("button", { name: "Continue to room size" }).click();
  await p.getByRole("heading", { name: "Room size", exact: true }).waitFor();
  await p.getByLabel("Available floor width (cm)", { exact: true }).fill("180");
  await p.getByLabel("Available floor depth (cm)", { exact: true }).fill("240");
  await p.getByRole("button", { name: "Back", exact: true }).click();
  assert.equal(
    await p.getByLabel("Equipment width (cm)", { exact: true }).inputValue(),
    "90",
  );
  await p.goBack();
  await p.getByRole("heading", { name: "Room size", exact: true }).waitFor();
  assert.equal(
    await p
      .getByLabel("Available floor depth (cm)", { exact: true })
      .inputValue(),
    "240",
  );
  // Active navigation retains drafts; reload clearing is tested in verify-fresh-session.
  await p.getByRole("heading", { name: "Room size", exact: true }).waitFor();
  assert.equal(
    await p
      .getByLabel("Available floor width (cm)", { exact: true })
      .inputValue(),
    "180",
  );
  const roomAI = p.locator("details.ai-panel").filter({
    has: p.getByText("Understand your room with AI", { exact: true }),
  });
  await roomAI.locator(":scope > summary").click();
  await roomAI.getByLabel("Room photo", { exact: true }).setInputFiles({
    name: "synthetic.jpg",
    mimeType: "image/jpeg",
    buffer: await sharp({
      create: { width: 640, height: 480, channels: 3, background: "#efe5d2" },
    })
      .jpeg()
      .toBuffer(),
  });
  await roomAI
    .getByRole("img", { name: "Selected AI image preview" })
    .waitFor();
  await roomAI
    .getByRole("combobox", { name: "Room type", exact: true })
    .selectOption("Living room");
  if (dir) await p.screenshot({ path: dir + "/room-390.png", fullPage: true });
  await p.getByRole("button", { name: "Continue to access space" }).click();
  await p.getByRole("button", { name: "Back", exact: true }).click();
  await roomAI
    .getByRole("img", { name: "Selected AI image preview" })
    .waitFor();
  assert.equal(
    await roomAI
      .getByRole("combobox", { name: "Room type", exact: true })
      .inputValue(),
    "Living room",
  );
  report.photoKeptInMemory = true;

  await p.getByRole("button", { name: "Continue to access space" }).click();
  await p.getByText("Advanced", { exact: true }).click();
  for (const [side, v] of [
    ["Left", "50"],
    ["Right", "50"],
    ["Front", "20"],
    ["Rear", "20"],
  ])
    await p.getByLabel(side + " allowance (cm)", { exact: true }).fill(v);
  await p
    .getByRole("combobox", { name: "Orientation", exact: true })
    .selectOption("original");
  await p.getByRole("button", { name: "Check fit & save" }).click();
  await p.locator("#main [role=alert]").first().waitFor();
  await p
    .getByLabel("I entered and reviewed all four selected allowances.", {
      exact: true,
    })
    .check();
  if (dir)
    await p.screenshot({ path: dir + "/access-390.png", fullPage: true });
  await p.getByRole("button", { name: "Check fit & save" }).click();
  await p.getByRole("heading", { name: "Space check", exact: true }).waitFor();
  await p.getByText("10 cm width shortfall", { exact: true }).waitFor();
  await p.getByText("Access space does not fit", { exact: true }).waitFor();
  await p.getByText("Footprint fits", { exact: true }).waitFor();
  assert.equal(
    await p.evaluate(
      () =>
        JSON.parse(localStorage.getItem("ruang:plan:v1")).measurements[
          "care-bed"
        ].width,
    ),
    90,
  );
  if (dir)
    await p.screenshot({
      path: dir + "/space-results-390.png",
      fullPage: true,
    });
  await p.getByRole("link", { name: "Check doorway", exact: true }).click();
  await p.getByLabel("Clear doorway width (cm)", { exact: true }).fill("80");
  await p
    .getByRole("combobox", { name: "Delivery setup", exact: true })
    .selectOption("assembled");
  await p
    .getByLabel("Equipment transport width (cm)", { exact: true })
    .fill("90");
  await p
    .getByLabel("I confirmed the doorway width and actual transport width", {
      exact: false,
    })
    .check();
  await p.getByRole("button", { name: "Check & save", exact: true }).click();
  await p
    .getByRole("heading", { name: "Doorway result", exact: true })
    .waitFor();
  if (dir)
    await p.screenshot({ path: dir + "/doorway-390.png", fullPage: true });
  await p.getByRole("link", { name: "Continue to planning results" }).click();
  await p
    .getByRole("heading", { name: "Your planning results", exact: true })
    .waitFor();
  const ai = p.getByRole("region", {
    name: "AI planning insights",
    exact: true,
  });
  assert.equal(await ai.getByRole("checkbox").isChecked(), false);
  assert.equal(
    await ai.getByRole("button", { name: "Explain results" }).isDisabled(),
    true,
  );
  assert.equal(report.calls.length, 0);
  if (dir)
    await p.screenshot({ path: dir + "/summary-390.png", fullPage: true });
  await ai.getByRole("checkbox").check();
  await ai.getByRole("button", { name: "Explain results" }).click();
  await p
    .getByText("Review access space and delivery arrangements.", {
      exact: true,
    })
    .waitFor();
  assert.equal(
    await p.getByText("Shortfall 10 cm.", { exact: true }).count(),
    0,
  );
  if (dir)
    await p.screenshot({ path: dir + "/insights-390.png", fullPage: true });
  const before = await p.evaluate(() => localStorage.getItem("ruang:plan:v1"));
  await p
    .getByRole("button", { name: "Explore layout alternatives", exact: true })
    .click();
  await p
    .getByRole("heading", { name: "Rotated orientation", exact: true })
    .waitFor();
  await p.getByText("Required: 190 × 240 cm", { exact: true }).waitFor();
  await p.getByText("Required: 240 × 190 cm", { exact: true }).waitFor();
  await p
    .getByText(
      "Neither orientation fits your selected space criteria and allowances.",
      { exact: true },
    )
    .waitFor();
  assert.equal(
    await p
      .getByText("Sufficient clearance for movement.", { exact: true })
      .count(),
    0,
  );
  assert.equal(
    await p
      .getByText("Requires more depth than width.", { exact: true })
      .count(),
    0,
  );
  if (dir)
    await p.screenshot({ path: dir + "/layouts-390.png", fullPage: true });
  const rotated = p.locator("article.orientation-option").filter({
    has: p.getByRole("heading", { name: "Rotated orientation", exact: true }),
  });
  await rotated
    .getByRole("button", { name: "Preview this orientation" })
    .click();
  assert.equal(
    await p.evaluate(() => localStorage.getItem("ruang:plan:v1")),
    before,
  );
  p.once("dialog", (d) => d.dismiss());
  await rotated
    .getByRole("button", { name: "Apply orientation", exact: true })
    .click();
  assert.equal(
    await p.evaluate(() => localStorage.getItem("ruang:plan:v1")),
    before,
  );
  p.once("dialog", (d) => d.accept());
  await rotated
    .getByRole("button", { name: "Apply orientation", exact: true })
    .click();
  await p.getByRole("heading", { name: "Access space", exact: true }).waitFor();
  assert.equal(
    await p
      .getByRole("combobox", { name: "Orientation", exact: true })
      .inputValue(),
    "rotated",
  );
  assert.equal(
    await p.getByLabel("Left allowance (cm)", { exact: true }).inputValue(),
    "50",
  );
  assert.equal(
    await p.evaluate(() => localStorage.getItem("ruang:plan:v1")),
    before,
  );
  await p.getByRole("button", { name: "Check fit & save" }).click();
  await p.getByText("60 cm width shortfall", { exact: true }).waitFor();
  assert.equal(
    await p.evaluate(
      () =>
        JSON.parse(localStorage.getItem("ruang:plan:v1")).doorways["care-bed"]
          .transportWidth,
    ),
    90,
  );
  for (const width of [320, 375, 390, 414, 430, 768, 1280]) {
    await p.setViewportSize({ width, height: 844 });
    for (const step of ["equipment", "room", "access", "results"]) {
      await openSavedFixture(
        p,
        base + "/space-fit?equipment=care-bed&step=" + step,
      );
      await p.locator(".workflow-heading").waitFor();
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        false,
        `${width} ${step}`,
      );
    }
    report.widths.push(width);
  }
  fail = true;
  await openSavedFixture(
    p,
    base + "/space-fit?equipment=care-bed&step=results&view=summary",
  );
  await p
    .getByRole("region", { name: "AI planning insights", exact: true })
    .getByRole("checkbox")
    .check();
  await p.getByRole("button", { name: "Explain results", exact: true }).click();
  await p
    .getByRole("heading", {
      name: "Manual planning fallback · Not AI-generated",
      exact: true,
    })
    .waitFor();
  assert.deepEqual(report.errors, []);
  report.draftRecovery = true;
  report.separateExplicitSaves = true;
  console.log(JSON.stringify(report));
} finally {
  await b.close();
  if (dir)
    await writeFile(
      dir + "/phase102-results.json",
      JSON.stringify(report, null, 2),
    );
}
