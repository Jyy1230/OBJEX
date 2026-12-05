/** Focused media/lifecycle checks. No GLB/AI/AR regression calls or external services. */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://127.0.0.1:3000",
  dir = process.env.RUANG_TEST_ARTIFACT_DIR ?? "/tmp/ruang-discovery-smoke";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const report = { checks: [], errors: [] };
async function context(options = {}) {
  const c = await browser.newContext({
    viewport: { width: 390, height: 844 },
    ...options,
  });
  if (process.env.RUANG_TEST_FETCH_PROXY === "true")
    await c.route(base + "/**", async (route) => {
      const q = route.request();
      if (q.url().includes("/api/")) return route.abort();
      const headers = { ...q.headers() };
      for (const k of [
        "host",
        "connection",
        "accept-encoding",
        "content-length",
      ])
        delete headers[k];
      const r = await fetch(q.url(), { headers, redirect: "manual" });
      const out = Object.fromEntries(r.headers);
      delete out["content-encoding"];
      delete out["content-length"];
      await route.fulfill({
        status: r.status,
        headers: out,
        body: Buffer.from(await r.arrayBuffer()),
      });
    });
  await c.route("**/api/**", (r) => r.abort());
  return c;
}

try {
  const c = await context(),
    p = await c.newPage();
  p.setDefaultTimeout(15000);
  const calls = [];
  p.on("pageerror", (e) => report.errors.push(e.message));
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
      },
    });
  });
  await p.goto(base + "/");
  const panel = p.locator(".equipment-discovery");
  await panel.locator(":scope > summary").click();
  assert.equal(
    await panel
      .getByText("Tell us your needs and explore suitable equipment options.", {
        exact: true,
      })
      .count(),
    1,
  );
  assert.equal(await panel.locator("textarea").count(), 1);
  assert.equal(
    await panel
      .getByLabel("Daily activities needing support (optional)")
      .count(),
    0,
  );
  const need = panel.getByRole("textbox", {
    name: "What do you need help with?",
    exact: true,
  });
  assert.equal(
    await need.getAttribute("placeholder"),
    "e.g. Preparing a bedroom for my elderly mother after discharge.",
  );
  const room = panel.getByRole("combobox", {
    name: "Where will you use it?",
    exact: true,
  });
  const submit = panel.getByRole("button", {
    name: "Find equipment",
    exact: true,
  });
  const consent = panel.getByRole("checkbox", {
    name: "I agree to share these inputs with external AI via Vercel AI Gateway.",
    exact: true,
  });
  const preferences = panel.locator(".discovery-preferences");
  assert.equal(await preferences.getAttribute("open"), null);
  assert.ok(await submit.isDisabled());
  const examples = [
    [
      "Hospital bed",
      "Plan space for a hospital bed in a bedroom",
      "Hospital Beds",
      "Bedroom",
    ],
    ["Home mobility", "Find a wheelchair for use at home", "Wheelchairs", ""],
    [
      "Bathroom support",
      "Explore a commode chair for the bathroom",
      "Commode Chairs",
      "Bathroom",
    ],
  ];
  for (const [label, text, category, place] of examples) {
    await panel.getByRole("button", { name: label, exact: true }).click();
    assert.equal(await need.inputValue(), text);
    assert.equal(await room.inputValue(), place);
    assert.equal(
      await panel
        .getByRole("button", { name: category, exact: true })
        .getAttribute("aria-pressed"),
      "true",
    );
  }
  assert.ok(await submit.isDisabled());
  assert.equal(calls.length, 0);
  await panel
    .getByRole("button", { name: "Commode Chairs", exact: true })
    .click();
  await panel.getByRole("button", { name: "Wheelchairs", exact: true }).click();
  await panel
    .getByRole("button", { name: "Walking Aids", exact: true })
    .click();
  assert.equal(await panel.locator("[aria-pressed=true]").count(), 2);
  await panel.getByRole("button", { name: "Wheelchairs", exact: true }).click();
  await panel
    .getByRole("button", { name: "Walking Aids", exact: true })
    .click();
  const description =
    "Preparing at home after discharge and needing help with daily activities.";
  await need.fill(description);
  await room.selectOption("");
  await consent.check();
  await submit.click();
  await panel
    .getByRole("heading", { name: "Lynx Lite 20-inch", exact: true })
    .waitFor();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].text, description);
  assert.deepEqual(calls[0].discovery, {
    categories: [],
    activity: "",
    terms: "Not decided",
  });
  assert.equal(calls[0].room, undefined);
  assert.equal(calls[0].consent, true);
  await need.fill("I need a wheelchair in my bedroom");
  await room.selectOption("Bathroom");
  assert.ok(await submit.isDisabled());
  assert.match(
    await panel.getByRole("alert").innerText(),
    /Please confirm the room/,
  );
  assert.equal(calls.length, 1);
  await room.selectOption("Bedroom");
  await preferences.locator("summary").click();
  const budget = panel.getByRole("spinbutton", {
    name: "Budget in RM (optional)",
    exact: true,
  });
  await budget.fill("-1");
  await submit.click();
  assert.equal(calls.length, 1);
  assert.equal(await budget.evaluate((e) => e.validity.rangeUnderflow), true);
  await budget.fill("200");
  await panel
    .getByRole("combobox", { name: "Rent or purchase", exact: true })
    .selectOption("Rent");
  await submit.click();
  await panel
    .getByRole("heading", { name: "Lynx Lite 20-inch", exact: true })
    .waitFor();
  assert.equal(calls.length, 2);
  assert.equal(calls[1].discovery.budget, 200);
  assert.equal(calls[1].discovery.terms, "Rent");
  assert.equal(calls[1].room, "Bedroom");
  assert.deepEqual(calls[1].discovery.categories, ["Wheelchairs"]);
  assert.equal(
    await panel
      .getByRole("link", { name: "Explore equipment", exact: true })
      .count(),
    1,
  );
  await panel
    .getByRole("button", { name: "Walking Aids", exact: true })
    .click();
  assert.ok(await submit.isDisabled());
  assert.match(
    await panel.getByRole("alert").innerText(),
    /equipment types do not match/,
  );
  await panel
    .getByRole("button", { name: "Walking Aids", exact: true })
    .click();
  await consent.uncheck();
  assert.ok(await submit.isDisabled());
  await panel
    .getByRole("button", { name: "Bathroom support", exact: true })
    .click();
  assert.equal(await room.inputValue(), "Bathroom");
  assert.equal(
    await panel
      .getByRole("link", { name: "Explore equipment", exact: true })
      .count(),
    0,
  );
  for (const size of ["Standard", "Large", "Extra large"]) {
    await p.getByRole("button", { name: /^Text size:/ }).click();
    await p.getByRole("radio", { name: size, exact: true }).check();
    await p.keyboard.press("Escape");
    for (const width of [320, 390, 1280]) {
      await p.setViewportSize({ width, height: 900 });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      assert.equal(
        await need.evaluate((e) => getComputedStyle(e).fontSize),
        "16px",
      );
      for (const box of await panel
        .locator("button")
        .evaluateAll((nodes) =>
          nodes.map((e) => ({ w: e.offsetWidth, h: e.offsetHeight })),
        ))
        assert.ok(box.w >= 44 && box.h >= 44);
      assert.ok(
        await submit.evaluate(
          (e) => e.offsetWidth === e.parentElement.clientWidth,
        ),
      );
      assert.equal(
        await panel
          .locator(":scope > summary")
          .evaluate((e) => getComputedStyle(e).fontSize),
        "15px",
      );
    }
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await panel.screenshot({ path: dir + "/discovery-mobile-xlarge.png" });
  assert.deepEqual(report.errors, []);
  assert.equal(calls.length, 2);
  report.checks.push(
    "Compact examples populate the combined need, categories and room; multi-select toggles remain independent.",
    "Consent/empty needs, room/category conflicts and invalid budget prevent submission; omitted optional fields and explicit preferences map to the existing schema.",
    "Recommendations remain filtered, stale results clear, and A/A+/A++ at 320/390/1280 have no overflow with 44px controls. All AI responses are intercepted fixtures.",
  );
  await writeFile(
    dir + "/report.json",
    JSON.stringify({ ...report, calls: calls.length }, null, 2),
  );
  for (const check of report.checks) console.log("PASS:", check);
} finally {
  await browser.close();
}
