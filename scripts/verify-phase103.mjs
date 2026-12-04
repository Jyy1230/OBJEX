import { openSavedFixture } from "./saved-plan-fixture.mjs";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://localhost:3000";
const dir = process.env.RUANG_TEST_ARTIFACT_DIR;
const a = "user-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
  b = "user-bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const plan = {
  version: 2,
  selected: [a, b],
  measurements: {
    [a]: {
      width: 100,
      depth: 200,
      roomWidth: 999,
      roomDepth: 999,
      confirmed: true,
      mode: "basic",
      source: "Synthetic QA tape measure",
    },
    [b]: {
      width: 150,
      depth: 190,
      roomWidth: 80,
      roomDepth: 80,
      confirmed: true,
      mode: "basic",
      source: "Synthetic QA supplier sheet",
    },
  },
  checklist: [],
  customEquipment: {
    [a]: {
      id: a,
      name: "QA family bed A",
      category: "Hospital Beds",
      notes: "Synthetic test only.",
    },
    [b]: { id: b, name: "QA family bed B", category: "Hospital Beds" },
  },
  doorways: {
    [a]: {
      doorwayWidth: 100,
      transportWidth: 90,
      confirmed: true,
      configuration: "assembled",
    },
    [b]: {
      doorwayWidth: 100,
      transportWidth: 110,
      confirmed: true,
      configuration: "assembled",
    },
  },
  optional: {},
  preparation: {},
  scenario: {
    roomWidth: 140,
    roomDepth: 230,
    mode: "advanced",
    orientation: "original",
    allowancesConfirmed: true,
    allowances: {
      left: { value: 20, purpose: "Caregiver access" },
      right: { value: 20, purpose: "Caregiver access" },
      front: { value: 10, purpose: "Walking space" },
      rear: { value: 10, purpose: "Walking space" },
    },
  },
};
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const report = { errors: [], posts: [], widths: [] };
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(20000);
  async function responsive() {
    for (const width of [320, 375, 390, 430, 1280]) {
      await p.setViewportSize({ width, height: 844 });
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        false,
      );
      for (const field of await p
        .locator("main input:not([type=checkbox]), main select")
        .all()) {
        if (await field.isVisible())
          assert.ok(
            Number.parseFloat(
              await field.evaluate((e) => getComputedStyle(e).fontSize),
            ) >= 16,
          );
      }
    }
    await p.setViewportSize({ width: 390, height: 844 });
  }

  p.on("pageerror", (e) => report.errors.push(e.message));
  await p.route("**/api/**", (r) => {
    report.posts.push(r.request().url());
    return r.abort();
  });
  if (dir) await mkdir(dir, { recursive: true });
  await openSavedFixture(p, base);
  await p.evaluate(
    (plan) => localStorage.setItem("ruang:plan:v1", JSON.stringify(plan)),
    plan,
  );
  await openSavedFixture(p, base + "/doorway?equipment=" + a);
  await p
    .getByRole("heading", { name: "Doorway check", exact: true })
    .waitFor();
  await p.getByLabel("Clear doorway width (cm)", { exact: true }).fill("80");
  await p
    .getByLabel("Optional extra width allowance (cm)", { exact: true })
    .fill("5");
  await p.getByRole("button", { name: "Check & save", exact: true }).click();
  assert.equal(
    await p
      .getByRole("heading", { name: "Doorway result", exact: true })
      .count(),
    0,
  );
  await p
    .getByLabel("I confirmed the doorway width and actual transport width", {
      exact: false,
    })
    .check();
  await responsive();
  if (dir)
    await p.screenshot({
      path: dir + "/doorway-input-390.png",
      fullPage: true,
    });
  await p.getByRole("button", { name: "Check & save", exact: true }).click();
  await p
    .getByRole("heading", { name: "15 cm shortfall", exact: true })
    .waitFor();
  await p
    .getByRole("img", {
      name: "Available 80 cm; transport 90 cm; extra 5 cm; required 95 cm",
      exact: true,
    })
    .waitFor();
  await responsive();
  if (dir)
    await p.screenshot({
      path: dir + "/doorway-result-390.png",
      fullPage: true,
    });
  await p
    .getByRole("button", { name: "Edit measurements", exact: true })
    .click();
  await p
    .getByRole("combobox", { name: "Delivery setup", exact: true })
    .selectOption("folded");
  assert.equal(
    await p
      .getByLabel("Equipment transport width (cm)", { exact: true })
      .inputValue(),
    "",
  );
  assert.equal(
    await p
      .getByLabel("I confirmed the doorway width and actual transport width", {
        exact: false,
      })
      .isChecked(),
    false,
  );
  await p
    .getByRole("button", { name: "Mark as not applicable", exact: true })
    .click();
  await p
    .getByRole("heading", { name: "Not applicable", exact: true })
    .waitFor();
  assert.equal(await p.getByRole("img", { name: /Available 80/ }).count(), 0);
  await p
    .getByRole("button", { name: "Edit measurements", exact: true })
    .click();
  await p
    .getByLabel("Equipment transport width (cm)", { exact: true })
    .fill("90");
  await p
    .getByLabel("I confirmed the doorway width and actual transport width", {
      exact: false,
    })
    .check();
  await p.getByRole("button", { name: "Check & save", exact: true }).click();
  assert.equal(
    await p.evaluate(
      (id) =>
        JSON.parse(localStorage.getItem("ruang:plan:v1")).optional[id]?.doorway,
      a,
    ),
    undefined,
  );
  const before = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("ruang:plan:v1")),
  );
  await p.getByRole("link", { name: "Compare equipment", exact: true }).click();
  await p
    .getByRole("heading", { name: "Compare equipment", exact: true })
    .waitFor();
  // Comparison selections are temporary; choose the second saved fixture explicitly.
  await p
    .getByRole("button", { name: "Change equipment", exact: true })
    .nth(1)
    .click();
  await p
    .getByRole("combobox", { name: "Option 2", exact: true })
    .selectOption(b);
  await p
    .getByRole("button", { name: "Change equipment", exact: true })
    .first()
    .click();
  assert.equal(
    await p
      .getByRole("combobox", { name: "Option 1", exact: true })
      .locator(`option[value="${b}"]`)
      .getAttribute("disabled"),
    "",
  );
  await p
    .getByRole("button", { name: "Edit shared criteria", exact: true })
    .click();
  await p.getByLabel("Shared floor width (cm)", { exact: true }).fill("180");
  await p.getByLabel("Shared floor depth (cm)", { exact: true }).fill("240");
  await p
    .getByRole("combobox", { name: /^Shared planning mode/ })
    .selectOption("advanced");
  for (const [side, value] of [
    ["left", "50"],
    ["right", "50"],
    ["front", "20"],
    ["rear", "20"],
  ])
    await p
      .getByLabel(`Shared ${side} allowance (cm)`, { exact: true })
      .fill(value);
  await p
    .getByLabel("I confirmed all four shared allowances.", { exact: true })
    .check();
  await p
    .getByText("Optional shared doorway criteria", { exact: true })
    .click();
  await p.getByLabel("Shared doorway width (cm)", { exact: true }).fill("80");
  await p
    .getByLabel("Shared doorway extra allowance (cm)", { exact: true })
    .fill("5");
  await responsive();
  if (dir)
    await p.screenshot({
      path: dir + "/shared-criteria-390.png",
      fullPage: true,
    });
  await p
    .getByRole("button", { name: "Save shared criteria", exact: true })
    .click();
  assert.deepEqual(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem("ruang:plan:v1")).measurements,
    ),
    before.measurements,
  );
  // Reload is fresh; explicitly resume saved criteria and reselect the temporary option.
  await openSavedFixture(p, p.url());
  await p
    .getByRole("button", { name: "Change equipment", exact: true })
    .nth(1)
    .click();
  await p
    .getByRole("combobox", { name: "Option 2", exact: true })
    .selectOption(b);
  await p.getByRole("button", { name: "Compare options", exact: true }).click();
  await p
    .getByRole("heading", { name: "Compare your options", exact: true })
    .waitFor();
  await p
    .getByTestId("compare-option-card")
    .nth(0)
    .getByText("20 cm width shortfall", { exact: true })
    .waitFor();
  for (const width of [320, 375, 390, 430, 768, 1280]) {
    await p.setViewportSize({ width, height: 844 });
    const boxes = await Promise.all(
      [0, 1].map((i) =>
        p.getByTestId("compare-option-card").nth(i).boundingBox(),
      ),
    );
    if (width < 768) assert.ok(boxes[1].y >= boxes[0].y + boxes[0].height + 16);
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      ),
      false,
    );
    report.widths.push(width);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  if (dir)
    await p.screenshot({
      path: dir + "/comparison-results-390.png",
      fullPage: true,
    });
  await p
    .getByRole("button", { name: "View details", exact: true })
    .nth(1)
    .click();
  await p
    .getByRole("heading", { name: "Option details", exact: true })
    .waitFor();
  await p.getByRole("img", { name: /Floor 180 by 240 cm/ }).waitFor();
  await p
    .getByRole("button", { name: "Set as preferred option", exact: true })
    .click();
  await p
    .getByText("Preferred option saved · QA family bed B", { exact: true })
    .waitFor();
  assert.equal(
    await p.getByRole("link", { name: "Review My Plan", exact: true }).count(),
    1,
  );
  await responsive();
  if (dir)
    await p.screenshot({
      path: dir + "/option-details-390.png",
      fullPage: true,
    });
  const after = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("ruang:plan:v1")),
  );
  assert.equal(after.preferred, b);
  assert.deepEqual(after.measurements, before.measurements);
  assert.deepEqual(after.doorways, before.doorways);
  await p.getByRole("button", { name: "Back to results", exact: true }).click();
  await p.goBack();
  await p
    .getByRole("heading", { name: "Option details", exact: true })
    .waitFor();
  await openSavedFixture(p, base + "/compare");
  await p
    .getByRole("combobox", { name: "Same equipment category", exact: true })
    .selectOption("Walking Aids");
  await p
    .getByRole("heading", { name: "Add a second option", exact: true })
    .waitFor();
  assert.equal(
    await p
      .getByRole("button", { name: "Compare options", exact: true })
      .isDisabled(),
    true,
  );
  assert.equal(
    await p
      .getByRole("link", { name: "Add custom equipment", exact: true })
      .count(),
    1,
  );
  await p
    .getByRole("link", { name: "Add custom equipment", exact: true })
    .click();
  await p
    .getByLabel("Equipment name", { exact: true })
    .fill("QA second walking aid");
  await p.getByLabel("Equipment width (cm)", { exact: true }).fill("65");
  await p.getByLabel("Equipment depth (cm)", { exact: true }).fill("105");
  await p
    .getByLabel("Measurement source", { exact: true })
    .fill("Synthetic fixture");
  await p
    .getByRole("button", {
      name: "Create equipment & add to My Plan",
      exact: true,
    })
    .click();
  await p
    .getByRole("heading", { name: "QA second walking aid", exact: true })
    .waitFor();
  // Continue through the saved custom equipment's explicit context, not a fresh page load.
  await p.getByRole("link", { name: "Compare options", exact: true }).click();
  await p
    .getByRole("heading", { name: "QA second walking aid", exact: true })
    .waitFor();
  assert.equal(
    await p
      .getByRole("combobox", { name: "Same equipment category", exact: true })
      .inputValue(),
    "Walking Aids",
  );
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.posts, []);
  console.log("PASS Phase 10.3 " + JSON.stringify(report));
} finally {
  await browser.close();
  if (dir)
    await writeFile(
      dir + "/phase103-results.json",
      JSON.stringify(report, null, 2),
    );
}
