import { openSavedFixture } from "./saved-plan-fixture.mjs";
import assert from "node:assert/strict";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const fixtures = JSON.parse(
  await readFile(new URL("../tests/ai-fixtures.json", import.meta.url), "utf8"),
);
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.RUANG_CHROMIUM_PATH ?? "/usr/bin/chromium",
    headless: true,
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    p.setDefaultTimeout(12000);
    const errors = [],
      requests = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/api/ai/*", async (route) => {
      const action = route.request().url().split("/").pop();
      requests.push(action);
      const input = route.request().postDataJSON();
      assert.equal(input.consent, true);
      assert.ok(!JSON.stringify(input.plan ?? {}).includes("referenceImage"));
      await new Promise((r) => setTimeout(r, 150));
      await route.fulfill({
        json: {
          data: fixtures[action],
          source: "live-ai",
          reviewRequired: true,
          model: "mocked-browser-test",
        },
      });
    });
    const base = process.env.RUANG_TEST_BASE_URL ?? "http://localhost:3000";
    await openSavedFixture(p, base);
    assert.equal(requests.length, 0);
    assert.equal(
      await p
        .getByRole("link", { name: "Start planning", exact: true })
        .getAttribute("href"),
      "/equipment",
    );
    let panel = p.locator("details").filter({
      has: p.getByText("Find equipment with AI", {
        exact: true,
      }),
    });
    await panel.locator(":scope > summary").click();
    await panel
      .getByLabel("What are you preparing your home for?")
      .fill("Preparing a bedroom for my mother. Need to plan space.");
    await panel.getByRole("checkbox").check();
    await panel
      .getByRole("button", { name: "Find equipment with AI", exact: true })
      .click();
    await panel
      .getByRole("link", { name: "Explore equipment", exact: true })
      .waitFor();
    assert.equal(requests.length, 1);
    await panel
      .getByRole("button", { name: "Find equipment with AI", exact: true })
      .click();
    await panel
      .getByRole("link", { name: "Explore equipment", exact: true })
      .waitFor();
    assert.equal(requests.length, 1);
    await openSavedFixture(p, base + "/equipment/custom");
    panel = p.locator("details").filter({
      has: p.getByText("Extract specifications with AI", { exact: true }),
    });
    await panel.locator(":scope > summary").click();
    await panel
      .getByLabel("Supplier description or specification text")
      .fill(
        "Equipment: Care bed; Overall width: 900 mm; Overall length: 2000 mm",
      );
    await panel.getByRole("checkbox").first().check();
    await panel
      .getByRole("button", { name: "Extract specifications", exact: true })
      .click();
    await panel
      .getByRole("heading", { name: "Review extracted specifications" })
      .waitFor();
    assert.equal(
      await p.getByLabel("Equipment width (cm)", { exact: true }).inputValue(),
      "",
    );
    assert.equal(
      await panel
        .getByRole("button", { name: "Review & apply specifications" })
        .isDisabled(),
      true,
    );
    assert.equal(
      await panel
        .getByLabel("Reviewed width (cm)", { exact: true })
        .inputValue(),
      "90",
    );
    await panel.getByRole("checkbox").last().check();
    await panel
      .getByRole("button", { name: "Review & apply specifications" })
      .click();
    assert.equal(
      await p.getByLabel("Equipment width (cm)", { exact: true }).inputValue(),
      "90",
    );
    const physical = p.getByLabel(
      "I confirmed the physical equipment width and depth",
      { exact: false },
    );
    assert.equal(await physical.isChecked(), false);
    await physical.check();
    await p
      .getByRole("button", { name: "Create equipment & add to My Plan" })
      .click();
    await p.waitForURL(/equipment=user-/);
    const id = new URL(p.url()).searchParams.get("equipment");
    await p
      .getByRole("link", { name: "Check your space", exact: true })
      .click();
    await p.getByRole("button", { name: "Continue to room size" }).click();
    await p
      .getByLabel("Available floor width (cm)", { exact: true })
      .fill("180");
    await p
      .getByLabel("Available floor depth (cm)", { exact: true })
      .fill("280");
    await p.getByRole("button", { name: "Continue to access space" }).click();
    await p.getByText("Advanced", { exact: true }).click();
    for (const [label, value] of [
      ["Left allowance (cm)", "60"],
      ["Right allowance (cm)", "60"],
      ["Front allowance (cm)", "20"],
      ["Rear allowance (cm)", "20"],
    ])
      await p.getByLabel(label, { exact: true }).fill(value);
    await p
      .getByLabel("I entered and reviewed all four selected allowances.")
      .check();
    await p
      .locator("select")
      .filter({ has: p.locator('option[value="auto"]') })
      .first()
      .selectOption("original");
    await p.getByRole("button", { name: "Check fit & save" }).click();
    await openSavedFixture(
      p,
      base + "/space-fit?equipment=" + id + "&step=room",
    );
    panel = p.locator("details").filter({
      has: p.getByText("Understand your room with AI", { exact: true }),
    });
    await panel.locator(":scope > summary").click();
    await panel.getByLabel("Room photo", { exact: true }).setInputFiles({
      name: "room.jpg",
      mimeType: "image/jpeg",
      buffer: await sharp({
        create: { width: 640, height: 480, channels: 3, background: "#eee" },
      })
        .jpeg()
        .toBuffer(),
    });
    await panel.getByRole("checkbox").first().check();
    await panel.getByRole("button", { name: "Analyse room photo" }).click();
    await panel
      .getByRole("textbox", { name: /Observation 1/ })
      .fill("I confirmed a cabinet beside the bed.");
    await panel.getByRole("button", { name: "Dismiss observation 2" }).click();
    await panel.getByRole("checkbox").last().check();
    await panel
      .getByRole("button", { name: "Save confirmed observations" })
      .click();
    const stored = await p.evaluate(() => localStorage.getItem("ruang:ai:v1"));
    assert.ok(stored.includes("I confirmed a cabinet"));
    assert.ok(!stored.includes("base64"));
    await openSavedFixture(
      p,
      base + "/space-fit?equipment=" + id + "&step=results&view=summary",
    );
    panel = p.getByRole("region", {
      name: "AI planning insights",
      exact: true,
    });
    await panel.getByRole("checkbox").check();
    await panel.getByRole("button", { name: "Explain results" }).click();
    await panel
      .getByRole("heading", { name: "Review your selected access allowances" })
      .waitFor();
    await panel
      .getByText("Calculated facts & sources", { exact: true })
      .click();
    await panel.getByText("210 × 240 cm", { exact: true }).first().waitFor();

    const before = await p.evaluate(() =>
      localStorage.getItem("ruang:plan:v1"),
    );
    await panel
      .getByRole("button", { name: "Explore layout alternatives" })
      .click();
    panel = p.getByRole("region", { name: "Compare layouts", exact: true });
    await panel
      .getByRole("heading", { name: "Review rotated orientation" })
      .waitFor();
    assert.equal(
      await p.evaluate(() => localStorage.getItem("ruang:plan:v1")),
      before,
    );
    await panel
      .getByRole("button", { name: "Preview this orientation" })
      .last()
      .click();
    p.once("dialog", (d) => d.accept());
    await panel
      .getByRole("button", { name: "Apply orientation" })
      .last()
      .click();
    assert.equal(
      await p
        .locator("select")
        .filter({ has: p.locator('option[value="auto"]') })
        .first()
        .inputValue(),
      "rotated",
    );
    assert.equal(
      await p.evaluate(() => localStorage.getItem("ruang:plan:v1")),
      before,
    );
    assert.equal(
      await p.getByLabel("Left allowance (cm)", { exact: true }).inputValue(),
      "60",
    );
    await openSavedFixture(p, base + "/my-plan?view=ai");
    panel = p.getByRole("region", { name: "AI preparation summary" });
    await panel.getByRole("checkbox").check();
    await panel.getByRole("button", { name: "Generate AI Summary" }).click();
    await panel
      .getByText("Full AI summary & questions", { exact: true })
      .click();
    await panel
      .getByRole("heading", { name: "Preparation overview" })
      .waitFor();
    assert.equal(
      await p.evaluate(
        () => JSON.parse(localStorage.getItem("ruang:ai:v1")).summary,
      ),
      undefined,
    );
    await panel
      .getByRole("button", { name: "Save AI summary locally" })
      .click();
    assert.ok(
      await p.evaluate(
        () => JSON.parse(localStorage.getItem("ruang:ai:v1")).summary,
      ),
    );
    await openSavedFixture(p, base + "/report");
    await p.getByText("AI summary", { exact: true }).click();
    await p.getByRole("heading", { name: "Preparation overview" }).waitFor();
    assert.ok(
      await p.getByRole("button", { name: "Print / Save as PDF" }).isVisible(),
    );
    await p.evaluate(() => {
      const plan = JSON.parse(localStorage.getItem("ruang:plan:v1"));
      plan.measurements[plan.selected[0]].roomWidth = 190;
      localStorage.setItem("ruang:plan:v1", JSON.stringify(plan));
      dispatchEvent(new Event("ruang-plan-updated"));
    });
    await p
      .getByText(
        "AI-assisted · OUTDATED — underlying plan changed; review or generate again",
        { exact: true },
      )
      .waitFor();
    if (process.env.RUANG_TEST_PDF)
      await p.pdf({
        path: process.env.RUANG_TEST_PDF,
        format: "A4",
        printBackground: true,
      });
    for (const width of [320, 375, 390, 414, 430, 768, 1280]) {
      await p.setViewportSize({ width, height: 900 });
      for (const path of [
        "/",
        "/equipment",
        "/equipment/custom",
        "/space-fit?equipment=" + id,
        "/doorway?equipment=" + id,
        "/compare",
        "/my-plan",
        "/report",
      ]) {
        await openSavedFixture(p, base + path);
        await p.waitForTimeout(100);
        for (const el of await p.locator("details.ai-panel").all())
          await el.evaluate((e) => (e.open = true));
        const overflow = await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        );
        assert.equal(overflow, false, `overflow ${width} ${path}`);
      }
    }
    await p.unroute("**/api/ai/*");
    await p.route("**/api/ai/*", async (route) => {
      await new Promise((r) => setTimeout(r, 500));
      await route.fulfill({
        status: 503,
        json: {
          code: "credits",
          error: "AI budget or credits are unavailable. Continue manually.",
        },
      });
    });
    await openSavedFixture(p, base);
    panel = p.locator("details").filter({
      has: p.getByText("Find equipment with AI", {
        exact: true,
      }),
    });
    await panel.locator(":scope > summary").click();
    await panel
      .getByLabel("What are you preparing your home for?")
      .fill("Different synthetic error-state test");
    await panel.getByRole("checkbox").check();
    await panel
      .getByRole("button", { name: "Find equipment with AI", exact: true })
      .click();
    await panel.getByRole("status").waitFor();
    assert.equal(
      await panel
        .getByRole("button", { name: "Find equipment with AI", exact: true })
        .isDisabled(),
      true,
    );
    await panel.getByRole("alert").waitFor();
    assert.ok(
      await p
        .getByRole("link", { name: "Start planning", exact: true })
        .isVisible(),
    );
    assert.deepEqual(errors, []);
    assert.deepEqual(
      [...new Set(requests)].sort(),
      Object.keys(fixtures).sort(),
    );
    if (process.env.RUANG_TEST_SCREENSHOT) {
      await p.setViewportSize({ width: 390, height: 844 });
      await openSavedFixture(p, base + "/report");
      await p.screenshot({
        path: process.env.RUANG_TEST_SCREENSHOT,
        fullPage: true,
      });
    }
    console.log(
      "PASS six contextual AI flows with browser mocks: no automatic calls, session reuse, spec review/apply, image upload/edit/dismiss/save, facts/layout explicit apply, summary explicit save/staleness, responsive 320–1280, no browser errors. No provider requests.",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
