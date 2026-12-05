import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://127.0.0.1:3076";
const dir = process.env.RUANG_TEST_ARTIFACT_DIR ?? "/tmp/ruang-ui-cleanup";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const report = { checks: [], api: [], errors: [], blockedModels: [] };
try {
  const c = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  if (process.env.RUANG_TEST_FETCH_PROXY === "true")
    await c.route(base + "/**", async (route) => {
      const req = route.request();
      if (req.method() !== "GET" || req.url().includes("/api/")) {
        report.api.push(req.url());
        return route.abort();
      }
      const headers = { ...req.headers() };
      for (const k of [
        "host",
        "connection",
        "accept-encoding",
        "content-length",
      ])
        delete headers[k];
      const r = await fetch(req.url(), { headers, redirect: "manual" });
      const h = Object.fromEntries(r.headers);
      delete h["content-encoding"];
      delete h["content-length"];
      await route.fulfill({
        status: r.status,
        headers: h,
        body: Buffer.from(await r.arrayBuffer()),
      });
    });
  await c.route("**/api/**", (r) => {
    report.api.push(r.request().url());
    return r.abort();
  });
  // This is a UI check, deliberately excluding 3D asset/native AR regression work.
  await c.route("**/models/**", (r) => {
    report.blockedModels.push(r.request().url());
    return r.abort();
  });
  const p = await c.newPage();
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => report.errors.push(e.message));
  const go = async (path) => {
    const r = await p.goto(base + path);
    assert.equal(r.status(), 200);
    await p.locator("main h1").waitFor();
  };
  const mark = (text) => {
    report.checks.push(text);
    console.log(text);
  };
  const stored = () =>
    p.evaluate(() =>
      JSON.parse(localStorage.getItem("ruang:plan:v1") ?? "null"),
    );
  const overflow = async () =>
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Horizontal overflow",
    );
  await go("/equipment/lew-01");
  const specifications = p.locator("details").filter({
    has: p.locator("summary").filter({ hasText: /^Specifications$/ }),
  });
  await specifications.locator("summary").click();
  assert.equal(
    await p.getByText("3D preview & accuracy", { exact: true }).count(),
    0,
  );
  assert.equal(
    await p.getByText("Specifications & source", { exact: true }).count(),
    0,
  );
  assert.equal(await p.locator("a.supplier-link").count(), 1);
  assert.match(await specifications.innerText(), /19 kg · Unconfirmed/);
  assert.equal(
    await p
      .getByText("Research sources & limitations", { exact: true })
      .count(),
    0,
  );
  await overflow();
  await go("/space-fit?equipment=wf-001");
  await p.getByRole("button", { name: "Continue", exact: true }).waitFor();
  assert.equal(
    await p
      .getByText("Measurement sources & product information", { exact: true })
      .count(),
    0,
  );
  const labels = await p.locator(".measurement-field-label").allTextContents();
  assert.deepEqual(labels, ["WidthSide to side", "LengthFront to back"]);
  const metrics = await p
    .locator(".measurement-field-label")
    .evaluateAll((es) =>
      es.map((e) => ({
        primary: getComputedStyle(e.querySelector("strong")).fontSize,
        secondary: getComputedStyle(e.querySelector("span")).fontSize,
      })),
    );
  assert.ok(
    metrics.every((m) => parseFloat(m.primary) > parseFloat(m.secondary)),
  );
  assert.equal(
    await p
      .getByText(
        "Based on your dimensions. Confirm suitability with your supplier or care team.",
        { exact: true },
      )
      .count(),
    0,
  );
  await p.getByRole("button", { name: "Continue", exact: true }).click();
  const ai = p.locator("details.ai-panel");
  await ai.locator(":scope > summary").click();
  assert.equal(await ai.locator("details.ai-panel").count(), 0);
  assert.equal(await ai.locator(":scope > summary .ai-chevron").count(), 1);
  await ai.getByRole("combobox").selectOption("Bedroom");
  assert.equal(await ai.getByLabel("Room photo", { exact: true }).count(), 1);
  assert.equal(
    await ai.getByText("Take room photo", { exact: true }).count(),
    1,
  );
  assert.ok(
    await ai
      .getByRole("button", { name: "Analyse room photo", exact: true })
      .isDisabled(),
  );
  await ai.locator(":scope > summary").click();
  await p
    .getByRole("spinbutton", { name: "Room width (cm)", exact: true })
    .fill("60");
  await p
    .getByRole("spinbutton", { name: "Room length (cm)", exact: true })
    .fill("60");
  await p
    .getByRole("button", { name: "Check if it fits", exact: true })
    .click();
  await p.getByRole("heading", { name: "It fits!", exact: true }).waitFor();
  assert.equal(await p.locator(".result-ar-card").count(), 0);
  assert.equal(
    await p
      .getByRole("link", { name: "See it in your room", exact: true })
      .count(),
    0,
  );
  assert.equal(
    await p
      .getByText(
        "Shown in its original position. Both positions were checked automatically.",
        { exact: true },
      )
      .count(),
    0,
  );
  assert.equal(
    await p
      .locator(".simple-spatial-diagram image")
      .first()
      .getAttribute("href"),
    "/images/top-view/wf-001.webp",
  );
  assert.match(
    await p.locator(".simple-spatial-diagram").first().innerText(),
    /Room.*Equipment/s,
  );
  await p.screenshot({ path: dir + "/clean-results.png", fullPage: true });
  mark(
    "Concise specifications/source link, two-level measurement labels, one room AI panel and clean fit result with original top-view image",
  );
  await go("/import");
  assert.equal(
    await p.getByText("Separate sample viewer", { exact: true }).count(),
    0,
  );
  assert.equal(await p.getByRole("link", { name: /Try Sheen/ }).count(), 0);
  await go("/preview");
  await p
    .getByRole("heading", { name: "Visualise your equipment", exact: true })
    .waitFor();
  assert.equal(await p.locator("model-viewer").count(), 0);
  assert.equal(
    await p
      .getByText("Sample Sheen Chair · Not care equipment", { exact: true })
      .count(),
    0,
  );
  mark(
    "User-facing sample entry removed; default preview offers care equipment/import without loading sample",
  );
  await go("/compare?equipment=wc-001");
  const cards = p.locator(".comparison-option");
  await cards
    .first()
    .getByRole("button", { name: "Change", exact: true })
    .waitFor();
  await cards
    .nth(1)
    .getByRole("button", { name: "Select equipment", exact: true })
    .click();
  await p
    .getByRole("combobox", { name: "Option B", exact: true })
    .selectOption("wc-002");
  const heights = await cards.evaluateAll((es) =>
    es.map((e) => e.getBoundingClientRect().height),
  );
  assert.ok(
    Math.abs(heights[0] - heights[1]) < 2,
    "Aligned equal-height setup cards",
  );
  assert.equal(
    await p.getByRole("combobox", { name: /Option [AB]/ }).count(),
    0,
  );
  assert.equal(
    await p.getByText("Product details & supplier", { exact: true }).count(),
    0,
  );
  await p
    .getByRole("spinbutton", {
      name: "Comparison room width (cm)",
      exact: true,
    })
    .fill("50");
  await p
    .getByRole("spinbutton", {
      name: "Comparison room length (cm)",
      exact: true,
    })
    .fill("80");
  await p.screenshot({ path: dir + "/comparison-setup.png", fullPage: true });
  await p.getByRole("button", { name: "Compare options", exact: true }).click();
  await p
    .getByRole("heading", { name: "Neither option fits", exact: true })
    .waitFor();
  assert.ok(
    await p
      .locator(".comparison-results")
      .evaluate((el) => el === document.activeElement),
  );
  assert.ok(
    (await p.locator(".comparison-results").boundingBox()).y < 60,
    "Result brought into view",
  );
  assert.equal(
    await p.locator(".equipment-comparison-table tbody tr").count(),
    5,
  );
  assert.match(
    await p.locator(".equipment-comparison-table").innerText(),
    /16 cm more width/,
  );
  assert.match(
    await p.locator(".equipment-comparison-table").innerText(),
    /20 cm more length/,
  );
  assert.match(
    await p.locator(".equipment-comparison-table").innerText(),
    /0\.66 m²/,
  );
  assert.equal(
    await p.locator(".comparison-layouts .diagram-legend").count(),
    1,
  );
  assert.equal(
    await p.locator(".comparison-layouts .shared-room-size").count(),
    1,
  );
  const firstRecord = JSON.stringify((await stored())?.measurements ?? {});
  await p.getByRole("button", { name: "Choose Option B", exact: true }).click();
  assert.equal((await stored()).preferred, "wc-002");
  assert.equal(JSON.stringify((await stored()).measurements), firstRecord);
  await p.mouse.move(0, 0);
  await p.waitForFunction(() => {
    const buttons = document.querySelectorAll(
      ".comparison-choice-actions button",
    );
    return (
      buttons.length === 2 &&
      getComputedStyle(buttons[0]).backgroundColor ===
        getComputedStyle(buttons[1]).backgroundColor
    );
  });
  const buttons = await p
    .locator(".comparison-choice-actions button")
    .evaluateAll((es) =>
      es.map((e) => ({
        width: e.getBoundingClientRect().width,
        height: e.getBoundingClientRect().height,
        bg: getComputedStyle(e).backgroundColor,
        border: getComputedStyle(e).borderColor,
      })),
    );
  assert.ok(Math.abs(buttons[0].width - buttons[1].width) < 2);
  assert.equal(buttons[0].height, buttons[1].height);
  assert.equal(buttons[0].bg, buttons[1].bg);
  assert.equal(buttons[0].border, buttons[1].border);
  for (const width of [320, 390, 1280]) {
    await p.setViewportSize({ width, height: 900 });
    await overflow();
    const boxes = await p
      .locator(".comparison-layout-grid > article")
      .evaluateAll((es) =>
        es.map((e) => ({
          x: e.getBoundingClientRect().x,
          y: e.getBoundingClientRect().y,
        })),
      );
    if (width === 320) assert.ok(boxes[1].y > boxes[0].y);
    else assert.equal(boxes[0].y, boxes[1].y);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: dir + "/comparison-results.png", fullPage: true });
  mark(
    "Compact selectors, equal cards, five-row result, genuine shortfalls, auto-scroll, common-scale responsive layouts and equal preference actions",
  );
  await p.getByRole("button", { name: "Edit comparison", exact: true }).click();
  await cards
    .first()
    .getByRole("button", { name: "Edit dimensions", exact: true })
    .click();
  await p
    .getByRole("spinbutton", { name: "Option A width (cm)", exact: true })
    .fill("40");
  await p
    .getByRole("spinbutton", { name: "Option A length (cm)", exact: true })
    .fill("50");
  await p.getByRole("button", { name: "Done", exact: true }).click();
  await cards
    .nth(1)
    .getByRole("button", { name: "Edit dimensions", exact: true })
    .click();
  await p
    .getByRole("spinbutton", { name: "Option B width (cm)", exact: true })
    .fill("45");
  await p
    .getByRole("spinbutton", { name: "Option B length (cm)", exact: true })
    .fill("55");
  await p.getByRole("button", { name: "Compare options", exact: true }).click();
  await p
    .getByRole("heading", { name: "Both options fit", exact: true })
    .waitFor();
  assert.match(
    await p.locator(".equipment-comparison-table").innerText(),
    /10 cm width left/,
  );
  assert.match(
    await p.locator(".equipment-comparison-table").innerText(),
    /30 cm length left/,
  );
  const footprintWidths = await p
    .locator(".comparison-layout-grid [data-footprint]")
    .evaluateAll((es) => es.map((e) => Number(e.getAttribute("width"))));
  assert.ok(Math.abs(footprintWidths[0] / 40 - footprintWidths[1] / 45) < 1e-6);
  assert.equal(await p.locator(".comparison-layout-grid image").count(), 1);
  assert.equal(
    await p.locator(".comparison-layout-grid image").getAttribute("href"),
    "/images/top-view/wc-001.webp",
  );
  assert.match(
    await p.locator(".comparison-layout-grid").innerText(),
    /Illustration only/,
  );
  assert.equal(JSON.stringify((await stored()).measurements), firstRecord);
  mark(
    "Dimension editing and recalculation retained; real model/fallback mapping and common physical scale preserved without overwriting saved dimensions",
  );
  assert.deepEqual(report.api, []);
  assert.deepEqual(report.errors, []);
  await writeFile(dir + "/report.json", JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
