/** Focused room-analysis checks with intercepted AI fixtures. No GLB/AI/AR regression calls or external services. */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://127.0.0.1:3000",
  dir = process.env.RUANG_TEST_ARTIFACT_DIR ?? "/tmp/ruang-room-smoke";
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
const fixture = {
  description:
    "Furniture appears near the intended equipment area. Decorative details are also visible.",
  observations: [
    "Cabinet: A cabinet appears beside the intended area.",
    "Floor: Furniture appears near the intended area.",
    "Window: Curtains are visible.",
  ],
  concerns: [
    "Floor: Furniture appears near the intended area.",
    "Route: A route may be obstructed.",
  ],
  measure: [
    "Floor width: Measure the clear floor width.",
    "Floor length: Measure the clear floor length.",
    "Nearby furniture: Measure where furniture will remain.",
    "Other area: Measure another area.",
  ],
  preparation: [
    "Measure the intended equipment area.",
    "Review every piece of furniture.",
  ],
  limitations: ["An image cannot establish physical dimensions."],
};
try {
  const c = await context();
  await c.addInitScript(() => {
    localStorage.setItem(
      "ruang:ai:v1",
      JSON.stringify({
        observations: {
          "wc-001": {
            items: ["Existing wheelchair note"],
            confirmedAt: "2026-12-06T00:00:00Z",
          },
        },
      }),
    );
  });
  const p = await c.newPage();
  p.on("pageerror", (e) => report.errors.push(e.message));
  let calls = 0;
  await p.route("**/api/ai/analyse-room", async (route) => {
    calls++;
    const input = route.request().postDataJSON();
    assert.equal(input.consent, true);
    assert.equal(input.equipmentId, "wf-001");
    assert.equal(input.room, "Living room");
    assert.match(input.image, /^data:image\/jpeg;base64,/);
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        source: "live-ai",
        model: "test-fixture-only",
        data: fixture,
      }),
    });
  });
  await p.goto(base + "/space-fit?equipment=wf-001");
  await p.getByRole("button", { name: "Continue", exact: true }).click();
  await p
    .getByRole("spinbutton", { name: "Room width (cm)", exact: true })
    .fill("240");
  await p
    .getByRole("spinbutton", { name: "Room length (cm)", exact: true })
    .fill("280");
  const panel = p.locator(".room-analysis");
  const open = async () => {
    if (!((await panel.getAttribute("open")) !== null))
      await panel.locator("summary").click();
  };
  await open();
  await panel
    .getByRole("combobox", { name: "Room type" })
    .selectOption("Living room");
  const analyse = panel.getByRole("button", {
    name: "Analyse room",
    exact: true,
  });
  assert.ok(await analyse.isDisabled());
  const upload = panel.locator('input[aria-label="Upload room photo"]');
  const file = "public/images/ruang-hero-poster.webp";
  await upload.setInputFiles({
    name: "not-a-photo.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("invalid"),
  });
  await panel.getByRole("alert").waitFor();
  assert.ok(await analyse.isDisabled());
  assert.equal(calls, 0);
  await upload.setInputFiles(file);
  await panel
    .getByRole("img", { name: "Selected room photo preview" })
    .waitFor();
  assert.ok(await analyse.isDisabled());
  await panel
    .getByRole("button", { name: "Delete photo", exact: true })
    .click();
  assert.equal(await panel.getByRole("img").count(), 0);
  assert.equal(await panel.locator("input[capture]").count(), 0);
  assert.equal(
    await panel
      .getByRole("button", { name: "Take photo", exact: true })
      .count(),
    0,
  );
  assert.equal(
    await panel
      .getByRole("button", { name: "Skip AI for now", exact: true })
      .count(),
    0,
  );
  const uploadButton = panel.getByRole("button", {
    name: "Upload photo",
    exact: true,
  });
  await uploadButton.evaluate(
    (e) =>
      new Promise((resolve) => {
        const check = () =>
          getComputedStyle(e).backgroundColor === "rgb(32, 93, 96)"
            ? resolve(true)
            : requestAnimationFrame(check);
        check();
      }),
  );
  await upload.setInputFiles(file);
  await panel
    .getByRole("img", { name: "Selected room photo preview" })
    .waitFor();
  await panel
    .getByRole("button", { name: "Change photo", exact: true })
    .click();
  await upload.setInputFiles(file);
  await panel.getByRole("checkbox").check();
  await p.waitForFunction(
    () => !document.querySelector('.room-photo [role="status"]'),
  );
  await analyse.click();
  await panel
    .getByRole("heading", { name: "Your room insights", exact: true })
    .waitFor();
  assert.equal(calls, 1);
  assert.equal(await panel.locator("details").count(), 0);
  assert.equal(await panel.locator("textarea").count(), 0);
  assert.equal(await panel.locator(".room-check-list li").count(), 3);
  const furniture = panel.getByRole("heading", {
    name: "Furniture nearby",
    exact: true,
  });
  assert.equal(await furniture.count(), 1);
  assert.equal(await furniture.locator("svg").count(), 1);
  const mainY = (await panel.locator(".room-finding").boundingBox()).y;
  const checkY = (
    await panel
      .getByRole("heading", { name: "Things to check", exact: true })
      .boundingBox()
  ).y;
  const measureY = (
    await panel
      .getByRole("heading", { name: "Where to measure", exact: true })
      .boundingBox()
  ).y;
  assert.ok(mainY < checkY && checkY < measureY);

  assert.equal(await panel.locator(".room-measure-row").count(), 3);
  assert.equal(
    await panel.locator(".room-finding p").textContent(),
    "Furniture appears near the intended equipment area.",
  );
  const save = panel.getByRole("button", {
    name: "Save & continue",
    exact: true,
  });
  assert.ok(await save.isDisabled());
  const check = panel.getByRole("checkbox", {
    name: "I've reviewed these observations.",
    exact: true,
  });
  assert.equal(
    await panel.locator(".room-check-list button,.room-check-list h4").count(),
    0,
  );
  assert.deepEqual(
    await panel.locator(".room-check-list li").allTextContents(),
    [
      "Furniture appears near the intended area.",
      "A route may be obstructed.",
      "A cabinet appears beside the intended area.",
    ],
  );
  const before = await p.evaluate(() => localStorage.getItem("ruang:ai:v1"));
  await panel
    .getByRole("button", { name: "Continue without saving", exact: true })
    .click();
  assert.equal(await panel.getAttribute("open"), null);
  assert.equal(
    await p.evaluate(() => localStorage.getItem("ruang:ai:v1")),
    before,
  );
  assert.equal(
    await p.locator(":focus").getAttribute("aria-label"),
    "Room width (cm)",
  );
  await open();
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
        `Overflow at ${size}/${width}`,
      );
      assert.equal(
        await panel
          .getByRole("heading", { name: "Your room insights", exact: true })
          .evaluate((e) => getComputedStyle(e).fontSize),
        "24px",
      );
      const boxes = await panel
        .locator(".room-result-actions button")
        .evaluateAll((nodes) =>
          nodes.map((e) => ({
            w: e.offsetWidth,
            h: e.offsetHeight,
            x: e.offsetLeft,
            radius: getComputedStyle(e).borderRadius,
            clipped: e.scrollWidth > e.clientWidth,
          })),
        );
      assert.equal(boxes.length, 3);
      assert.ok(
        boxes.every(
          (b) =>
            b.w === boxes[0].w &&
            b.h === boxes[0].h &&
            b.x === boxes[0].x &&
            b.h >= 48 &&
            b.radius === "12px" &&
            !b.clipped,
        ),
      );
      assert.equal(
        await panel
          .locator(".room-result-actions")
          .evaluate((e) => getComputedStyle(e).rowGap),
        "12px",
      );
      assert.equal(
        await panel
          .locator("summary")
          .evaluate((e) => getComputedStyle(e).fontSize),
        "15px",
      );
      assert.equal(
        await panel
          .locator("summary")
          .evaluate((e) => getComputedStyle(e).fontWeight),
        "600",
      );
    }
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await panel.screenshot({ path: dir + "/insights-mobile-xlarge.png" });
  await check.check();
  const planBefore = await p.evaluate(() =>
    localStorage.getItem("ruang:plan:v1"),
  );
  await p.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "ruang:ai:v1") {
        Storage.prototype.setItem = original;
        throw new DOMException("Test storage failure", "QuotaExceededError");
      }
      return original.call(this, key, value);
    };
  });
  await save.click();
  await panel
    .getByRole("alert")
    .filter({ hasText: "AI notes could not be saved" })
    .waitFor();
  assert.notEqual(await panel.getAttribute("open"), null);
  assert.equal(
    await p.evaluate(() => localStorage.getItem("ruang:ai:v1")),
    before,
  );
  await save.click();
  assert.equal(await panel.getAttribute("open"), null);
  const stored = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("ruang:ai:v1")),
  );
  assert.deepEqual(stored.observations["wf-001"].items, [
    "Floor: Furniture appears near the intended area.",
    "Route: A route may be obstructed.",
    "Cabinet: A cabinet appears beside the intended area.",
  ]);
  assert.deepEqual(stored.observations["wc-001"].items, [
    "Existing wheelchair note",
  ]);
  assert.ok(!JSON.stringify(stored).includes("data:image"));
  assert.equal(
    await p.evaluate(() => localStorage.getItem("ruang:plan:v1")),
    planBefore,
  );
  assert.equal(
    await p
      .getByRole("spinbutton", { name: "Room width (cm)", exact: true })
      .inputValue(),
    "240",
  );
  await open();
  await panel
    .getByRole("button", { name: "Change photo or room type", exact: true })
    .click();
  assert.ok(!(await panel.getByRole("checkbox").isChecked()));
  await panel.locator("summary").click();
  assert.equal(await panel.getAttribute("open"), null);
  assert.equal(
    await p
      .getByRole("spinbutton", { name: "Room width (cm)", exact: true })
      .inputValue(),
    "240",
  );
  assert.equal(calls, 1, "No automatic retry or additional AI call");
  assert.deepEqual(report.errors, []);
  report.checks.push(
    "Upload validation, upload-only controls, preview/change/delete, explicit external consent, single mocked analysis, capped insights and no default editors.",
    "Compact read-only bullets; manual flow and continue without saving; confirmed save preserves other notes, measurements and photo privacy.",
    "A/A+/A++ at 320/390/1280 without overflow; smaller semibold heading and equal aligned full-width buttons. No live AI requests.",
  );
  await writeFile(
    dir + "/report.json",
    JSON.stringify({ ...report, calls }, null, 2),
  );
  for (const check of report.checks) console.log("PASS:", check);
} finally {
  await browser.close();
}
