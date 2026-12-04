import assert from "node:assert/strict";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const b = await chromium.launch({
  executablePath: process.env.RUANG_CHROMIUM_PATH ?? "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(10000);
  const calls = [];
  await p.route("**/api/ai/discover-equipment", async (route) => {
    calls.push(route.request().postDataJSON());
    const item = (equipmentId) => ({
      equipmentId,
      reason: "Review the model's dimensions.",
      considerations: [],
    });
    await route.fulfill({
      json: {
        data: {
          recommendations: [item("wc-001"), item("bed-001"), item("cc-001")],
          confirm: [],
          questions: [],
        },
        source: "live-ai",
        model: "mock-browser",
        reviewRequired: true,
      },
    });
  });
  await p.goto(process.env.RUANG_TEST_BASE_URL ?? "http://localhost:3000");
  const panel = p
    .locator("details")
    .filter({ has: p.getByText("Find equipment with AI", { exact: true }) });
  await panel.locator(":scope > summary").click();
  const text = await panel.innerText();
  assert.doesNotMatch(text, /Merancang|想为|Bahasa Melayu|Mandarin/);
  const need = panel.getByLabel("What are you preparing your home for?");
  const room = panel.locator("select").nth(0);
  const submit = panel.getByRole("button", {
    name: "Find equipment with AI",
    exact: true,
  });
  await panel.getByRole("checkbox").check();
  await need.fill("I need a wheelchair in my bedroom");
  await room.selectOption("Bathroom");
  assert.equal(await submit.isDisabled(), true);
  assert.match(
    await panel.getByRole("alert").innerText(),
    /Please confirm the room/,
  );
  assert.equal(calls.length, 0);
  await room.selectOption("Bedroom");
  await panel.getByLabel("Optional budget in RM").fill("200");
  await panel.locator("select").nth(1).selectOption("Rent");
  await submit.click();
  await panel.getByRole("heading", { name: "Lynx Lite 20-inch" }).waitFor();
  assert.equal(
    await panel.getByRole("link", { name: "Explore equipment" }).count(),
    1,
  );
  assert.deepEqual(calls[0].discovery.categories, ["Wheelchairs"]);
  assert.equal(calls[0].discovery.budget, 200);
  assert.equal(calls[0].discovery.terms, "Rent");
  assert.equal(calls[0].room, "Bedroom");
  await panel
    .getByRole("button", { name: "Explore a commode chair for the bathroom" })
    .click();
  assert.equal(await room.inputValue(), "Bathroom");
  assert.equal(
    await panel.getByRole("link", { name: "Explore equipment" }).count(),
    0,
  );
  for (const width of [320, 390, 430, 1280]) {
    await p.setViewportSize({ width, height: 844 });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
  }
  console.log(
    "PASS Discovery: English, mismatch blocks calls, structured constraints, category filtering, stale clearing, synchronized examples and mobile overflow.",
  );
} finally {
  await b.close();
}
