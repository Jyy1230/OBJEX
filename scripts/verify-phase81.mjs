import { openSavedFixture } from "./saved-plan-fixture.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://localhost:3000";
const fixtures = JSON.parse(
  await readFile(new URL("../tests/ai-fixtures.json", import.meta.url), "utf8"),
);
const id = "user-11111111-1111-4111-8111-111111111111";
const plan = {
  version: 2,
  selected: [id],
  checklist: [],
  customEquipment: { [id]: { id, name: "QA bed", category: "Hospital Beds" } },
  measurements: {
    [id]: {
      width: 90,
      depth: 200,
      confirmed: true,
      source: "Synthetic QA",
      mode: "advanced",
      orientation: "original",
      roomWidth: 180,
      roomDepth: 280,
      allowancesConfirmed: true,
      allowances: {
        left: { value: 60, purpose: "Caregiver access" },
        right: { value: 60, purpose: "Caregiver access" },
        front: { value: 20, purpose: "Walking space" },
        rear: { value: 20, purpose: "Walking space" },
      },
    },
  },
  doorways: {
    [id]: {
      doorwayWidth: 80,
      transportWidth: 90,
      configuration: "assembled",
      confirmed: true,
    },
  },
  optional: {},
  preparation: {},
};
const browser = await chromium.launch({
  executablePath: process.env.RUANG_CHROMIUM_PATH ?? "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript((plan) => {
    if (!localStorage.getItem("ruang:plan:v1"))
      localStorage.setItem("ruang:plan:v1", JSON.stringify(plan));
  }, plan);
  let fail = false,
    calls = 0;
  await p.route("**/api/ai/*", async (r) => {
    calls++;
    const action = r.request().url().split("/").pop();
    if (action === "recommend-layout") {
      if (fail)
        return r.fulfill({
          status: 503,
          json: {
            code: "output",
            error:
              "AI output could not be validated. Manual planning remains available.",
          },
        });
      return r.fulfill({
        json: {
          source: "live-ai",
          model: "browser-fixture",
          data: {
            options: [
              {
                orientation: "original",
                title: "Option 1: Original (0°)",
                recommendation: "Review the selected access space.",
                benefits: [],
                tradeoffs: [],
                measure: [],
              },
              {
                orientation: "rotated",
                title: "Invalid dimensions",
                recommendation: "Width 999 cm",
                benefits: [],
                tradeoffs: [],
                measure: [],
              },
            ],
            limitations: [],
          },
        },
      });
    }
    return r.fulfill({
      json: {
        source: "live-ai",
        model: "browser-fixture",
        data: fixtures[action],
      },
    });
  });
  await openSavedFixture(
    p,
    base + "/space-fit?equipment=" + id + "&step=results&view=layouts",
  );
  let panel = p.getByRole("region", { name: "Compare layouts", exact: true });
  await panel
    .getByText("Optional AI layout commentary", { exact: true })
    .click();
  await panel.getByRole("checkbox").check();
  const before = await p.evaluate(() => localStorage.getItem("ruang:plan:v1"));
  await panel
    .getByRole("button", { name: "Suggest layout alternatives" })
    .click();
  await panel
    .getByRole("heading", { name: "Option 1: Original (0°)", exact: true })
    .waitFor();
  await panel
    .getByText(
      "Some optional suggestions could not be validated and were omitted.",
    )
    .waitFor();
  assert.equal(
    await p.evaluate(() => localStorage.getItem("ruang:plan:v1")),
    before,
  );
  assert.equal(
    await panel.getByText("Invalid dimensions", { exact: true }).count(),
    0,
  );
  for (const width of [320, 375, 390, 414, 430]) {
    await p.setViewportSize({ width, height: 844 });
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      ),
      false,
    );
  }
  fail = true;
  await openSavedFixture(p, base + "/space-fit?equipment=" + id + "&step=room");
  await p.getByLabel("Available floor width (cm)", { exact: true }).fill("179");
  await p.getByRole("button", { name: "Continue to access space" }).click();
  await p.getByRole("button", { name: "Check fit & save" }).click();
  const beforeFailure = await p.evaluate(() =>
    localStorage.getItem("ruang:plan:v1"),
  );
  await p.getByRole("button", { name: "Explore layouts", exact: true }).click();
  panel = p.getByRole("region", { name: "Compare layouts", exact: true });
  await panel
    .getByText("Optional AI layout commentary", { exact: true })
    .click();
  await panel.getByRole("checkbox").check();
  await panel
    .getByRole("button", { name: "Suggest layout alternatives" })
    .click();
  await panel.getByRole("alert").waitFor();
  await panel
    .getByText("Manual calculation · No AI output", { exact: true })
    .first()
    .waitFor();
  await panel
    .getByText("Required: 210 × 240 cm", { exact: true })
    .last()
    .waitFor();
  assert.equal(
    await p.evaluate(() => localStorage.getItem("ruang:plan:v1")),
    beforeFailure,
  );
  await openSavedFixture(p, base + "/equipment/custom?equipment=" + id);
  await p.getByRole("button", { name: "Edit equipment", exact: true }).click();
  panel = p.locator("details.ai-panel").filter({
    has: p.getByText("Extract specifications with AI", { exact: true }),
  });
  await panel.locator(":scope > summary").click();
  await panel
    .getByLabel("Supplier description or specification text")
    .fill(
      "Care bed; Overall width: 900 mm; Overall length: 2000 mm; Mattress width: 800 mm",
    );
  await panel.getByRole("checkbox").first().check();
  await panel
    .getByRole("button", { name: "Extract specifications", exact: true })
    .click();
  await panel
    .getByRole("heading", { name: "Review extracted specifications" })
    .waitFor();
  await panel.getByRole("checkbox").last().check();
  p.once("dialog", (d) => d.dismiss());
  await panel
    .getByRole("button", { name: "Review & apply specifications" })
    .click();
  const physical = p.getByLabel(
    "I confirmed the physical equipment width and depth",
    { exact: false },
  );
  assert.equal(await physical.isChecked(), true);
  p.once("dialog", (d) => d.accept());
  await panel
    .getByRole("button", { name: "Review & apply specifications" })
    .click();
  assert.equal(await physical.isChecked(), false);
  assert.equal(
    await p.getByLabel("Equipment width (cm)", { exact: true }).inputValue(),
    "90",
  );
  assert.equal(
    await p.evaluate(() => localStorage.getItem("ruang:plan:v1")),
    beforeFailure,
  );
  await physical.check();
  await p.getByRole("button", { name: "Save changes", exact: true }).click();
  await p.getByRole("heading", { name: "Care bed", exact: true }).waitFor();
  const saved = await p.evaluate(
    (id) => JSON.parse(localStorage.getItem("ruang:plan:v1")).measurements[id],
    id,
  );
  assert.equal(saved.confirmed, true);
  assert.equal(saved.reviewedSpecifications.width.original, "900 mm");
  assert.equal(saved.reviewedSpecifications.height.cm, null);
  await openSavedFixture(p, base + "/my-plan?view=ai");
  await p
    .getByRole("heading", { name: "AI preparation summary", exact: true })
    .waitFor();
  const order = await p.evaluate(() => {
    const h = document.querySelector("h1");
    const ai = document.querySelector('[aria-label="AI preparation summary"]');
    return Boolean(
      h.compareDocumentPosition(ai) & Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });
  assert.equal(order, true);
  assert.deepEqual(errors, []);
  console.log(
    "PASS 8.1: partial layout validation, accurate manual fallback, no silent mutation, confirmed replacement cancel/accept, separate physical action, retained extraction evidence, summary placement. Mock calls:",
    calls,
  );
} finally {
  await browser.close();
}
