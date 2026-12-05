import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://127.0.0.1:3077",
  dir = process.env.RUANG_TEST_ARTIFACT_DIR ?? "/tmp/ruang-individual-planning";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const report = {
  checks: [],
  mockAIRequests: [],
  unexpectedAPI: [],
  errors: [],
};
const summary = {
  overview: "Review the selected equipment plan.",
  findings: ["Use the recorded measurements for planning."],
  issues: [],
  steps: ["Review the measurements."],
  supplierQuestions: [],
  careTeamQuestions: [],
  missing: [],
};
try {
  const c = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
    acceptDownloads: true,
  });
  await c.route("**/api/**", async (route) => {
    const req = route.request(),
      action = new URL(req.url()).pathname.split("/").at(-1);
    if (
      !["summarise-report", "spatial-advice", "recommend-layout"].includes(
        action,
      )
    ) {
      report.unexpectedAPI.push(req.url());
      return route.abort();
    }
    const body = req.postDataJSON();
    report.mockAIRequests.push({ action, body });
    const data =
      action === "summarise-report"
        ? summary
        : action === "spatial-advice"
          ? {
              headline: "Review this position.",
              findings: [
                "Review the selected position against your measurements.",
              ],
              nextSteps: [
                "Measure a larger clear floor area.",
                "Compare another equipment option.",
                "Review the alternate position.",
                "Discuss the equipment with your supplier.",
              ],
              verify: [],
              missing: [],
            }
          : {
              options: [
                {
                  orientation: "original",
                  title: "Original position",
                  recommendation: "Review the equipment position.",
                  benefits: [],
                  tradeoffs: [],
                  measure: [],
                },
                {
                  orientation: "rotated",
                  title: "Sideways position",
                  recommendation: "Review available floor space.",
                  benefits: [],
                  tradeoffs: [],
                  measure: [],
                },
              ],
              limitations: [],
            };
    // Injected contract fixture only. No request reaches an API route or paid provider.
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        source: "live-ai",
        model: "browser-test-fixture",
        data,
      }),
    });
  });
  await c.route("**/models/**", (r) => r.abort());
  const p = await c.newPage();
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => report.errors.push(e.message));
  const go = async (path) => {
    const r = await p.goto(base + path);
    assert.equal(r.status(), 200);
    await p.locator("main h1").first().waitFor();
  };
  const mark = (text) => {
    report.checks.push(text);
    console.log(text);
  };
  const stored = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("ruang:plan:v1")));
  const plan = {
    version: 2,
    selected: ["wc-001", "wf-001"],
    preferred: "wf-001",
    measurements: {
      "wc-001": {
        width: 66,
        depth: 100,
        roomWidth: 120,
        roomDepth: 80,
        confirmed: false,
        mode: "basic",
        source: "Wheelchair source only",
        footprintCheck: "[66,100,120,80]",
      },
      "wf-001": {
        width: 58,
        depth: 53,
        roomWidth: 60,
        roomDepth: 60,
        confirmed: false,
        mode: "basic",
        source: "PRIVATE_FRAME_SOURCE",
      },
    },
    checklist: ["PRIVATE_GLOBAL_NOTE"],
    customEquipment: {},
    doorways: {},
    optional: {},
    preparation: {},
    scenario: { roomWidth: 999, roomDepth: 999, source: "PRIVATE_SCENARIO" },
  };
  const state = {
    observations: {
      "wc-001": { items: ["Wheelchair observation only"], confirmedAt: "now" },
      "wf-001": { items: ["PRIVATE_FRAME_OBSERVATION"], confirmedAt: "now" },
    },
    summary: {
      fingerprint: "old-global",
      data: { ...summary, overview: "PRIVATE_GLOBAL_AI_SUMMARY" },
      model: "old",
      createdAt: "now",
    },
  };
  await go("/my-plan");
  await p.evaluate(
    ({ plan, state }) => {
      localStorage.setItem("ruang:plan:v1", JSON.stringify(plan));
      localStorage.setItem("ruang:ai:v1", JSON.stringify(state));
    },
    { plan, state },
  );
  await go("/my-plan");
  const cards = p.locator(".simple-plan-item");
  assert.equal(await cards.count(), 2);
  await cards
    .first()
    .getByRole("link", { name: "View result", exact: true })
    .waitFor();
  await cards
    .nth(1)
    .getByRole("link", { name: "Check your space", exact: true })
    .waitFor();
  assert.equal(
    await cards
      .first()
      .getByRole("link", { name: "View report", exact: true })
      .getAttribute("href"),
    "/report?equipment=wc-001",
  );
  await go("/report");
  assert.equal(await p.locator(".report-item").count(), 0);
  assert.ok(
    await p
      .getByRole("button", { name: "View report", exact: true })
      .isDisabled(),
  );
  await p
    .getByRole("combobox", { name: "Report equipment", exact: true })
    .selectOption("wc-001");
  await p.getByRole("link", { name: "View report", exact: true }).click();
  await p
    .getByRole("heading", { name: "Lynx Lite 20-inch report", exact: true })
    .waitFor();
  assert.equal(await p.locator(".report-item").count(), 1);
  assert.doesNotMatch(
    await p.locator("main").innerText(),
    /MM\/1407|PRIVATE_FRAME|PRIVATE_GLOBAL|PRIVATE_SCENARIO/,
  );
  const downloadPromise = p.waitForEvent("download");
  await p
    .getByRole("button", { name: "Download summary", exact: true })
    .click();
  const download = await downloadPromise;
  assert.equal(
    download.suggestedFilename(),
    "RUANG_Lynx_Lite_20-inch_Report.txt",
  );
  const text = await readFile(await download.path(), "utf8");
  assert.match(text, /Lynx Lite 20-inch/);
  assert.match(text, /Wheelchair observation only/);
  assert.doesNotMatch(
    text,
    /MM\/1407|PRIVATE_FRAME|PRIVATE_GLOBAL|PRIVATE_SCENARIO/,
  );
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text) => {
          window.__copied = text;
        },
      },
      configurable: true,
    }),
  );
  await p.getByRole("button", { name: "Copy summary", exact: true }).click();
  assert.equal(
    (await p.evaluate(() => window.__copied)).replace(/^Created:.*$/m, ""),
    text.replace(/^Created:.*$/m, ""),
  );
  await p.waitForFunction(
    () => document.title === "RUANG_Lynx_Lite_20-inch_Report",
  );
  await p.evaluate(() => {
    window.print = () => {
      window.__printedTitle = document.title;
      window.dispatchEvent(new Event("beforeprint"));
      window.dispatchEvent(new Event("afterprint"));
    };
  });
  await p
    .getByRole("button", { name: "Print / Save as PDF", exact: true })
    .click();
  assert.equal(
    await p.evaluate(() => window.__printedTitle),
    "RUANG_Lynx_Lite_20-inch_Report",
  );
  await go("/report?equipment=wf-001");
  await p.locator(".preparation-report").waitFor();
  assert.doesNotMatch(
    await p.locator(".preparation-report").innerText(),
    /Lynx Lite|Wheelchair source/,
  );
  assert.match(await p.locator(".preparation-report").innerText(), /MM\/1407/);
  mark(
    "Two saved IDs produce isolated reports, download/copy contents and product-named print title; no default bulk export",
  );
  await go("/my-plan?view=summary");
  assert.equal(await p.locator(".individual-ai-summary").count(), 0);
  await p
    .getByRole("combobox", { name: "Report equipment", exact: true })
    .selectOption("wc-001");
  await p.getByRole("link", { name: "Continue", exact: true }).click();
  await p
    .getByRole("heading", {
      name: "AI summary for Lynx Lite 20-inch",
      exact: true,
    })
    .waitFor();
  assert.equal(report.mockAIRequests.length, 0);
  await p.getByRole("checkbox").check();
  await p
    .getByRole("button", { name: "Generate AI summary", exact: true })
    .click();
  await p.getByText(summary.overview, { exact: true }).waitFor();
  const request = report.mockAIRequests.at(-1);
  assert.equal(request.action, "summarise-report");
  assert.equal(request.body.equipmentId, "wc-001");
  assert.deepEqual(request.body.plan.selected, ["wc-001"]);
  assert.deepEqual(Object.keys(request.body.plan.measurements), ["wc-001"]);
  assert.equal(request.body.plan.preferred, undefined);
  assert.doesNotMatch(
    JSON.stringify(request.body),
    /wf-001|PRIVATE_FRAME|PRIVATE_GLOBAL|PRIVATE_SCENARIO/,
  );
  await p
    .getByRole("button", { name: "Save summary to this report", exact: true })
    .click();
  await go("/report?equipment=wc-001");
  await p.locator(".report-ai-summary").waitFor();
  assert.match(
    await p.locator(".report-ai-summary").innerText(),
    /Review the selected equipment plan/,
  );
  await go("/report?equipment=wf-001");
  assert.equal(await p.locator(".report-ai-summary").count(), 0);
  mark(
    "Injected AI summary request and locally saved summary are selected-ID only; unrelated observations and legacy bulk summary are excluded",
  );
  await go("/space-fit?equipment=wc-001&step=results&resume=true");
  await p.getByRole("heading", { name: "It fits!", exact: true }).waitFor();
  const savedBefore = JSON.stringify((await stored()).measurements["wc-001"]);
  assert.match(
    await p.locator(".simple-spatial-diagram image").getAttribute("transform"),
    /rotate\(90/,
  );
  await p.getByRole("button", { name: "Rotate 90°", exact: true }).click();
  await p.getByRole("heading", { name: "Does not fit", exact: true }).waitFor();
  assert.match(
    await p.locator(".remaining-space").innerText(),
    /54 cm remaining in width.*20 cm more length needed/,
  );
  assert.equal(
    await p.locator(".simple-spatial-diagram image").getAttribute("transform"),
    null,
  );
  assert.match(
    await p.locator(".orientation-preview-context").innerText(),
    /Automatic check: Fits/,
  );
  assert.equal(
    JSON.stringify((await stored()).measurements["wc-001"]),
    savedBefore,
  );
  assert.equal(await p.locator("[data-overflow]").count(), 2);
  assert.equal(
    await p.locator("[data-footprint]").getAttribute("fill"),
    "var(--seafoam)",
  );
  const insights = p.locator(".result-insights");
  const previousRequests = report.mockAIRequests.length;
  await insights.locator(":scope > summary").click();
  assert.equal(report.mockAIRequests.length, previousRequests);
  assert.equal(await insights.locator("details").count(), 0);
  await insights.getByRole("checkbox").check();
  await insights
    .getByRole("button", { name: "Explain my result", exact: true })
    .click();
  await insights
    .getByRole("heading", { name: "What you can do", exact: true })
    .waitFor();
  assert.equal(await insights.locator(".simple-ai-answer li").count(), 3);
  const explanation = report.mockAIRequests.at(-1);
  assert.equal(explanation.body.measurements.previewOrientation, "original");
  assert.deepEqual(explanation.body.plan.selected, ["wc-001"]);
  assert.doesNotMatch(
    JSON.stringify(explanation.body),
    /PRIVATE_FRAME|PRIVATE_GLOBAL|wf-001/,
  );
  await insights
    .getByRole("button", { name: "View alternative position", exact: true })
    .click();
  await p.getByRole("heading", { name: "It fits!", exact: true }).waitFor();
  assert.equal(
    JSON.stringify((await stored()).measurements["wc-001"]),
    savedBefore,
  );
  const beforeLayout = report.mockAIRequests.length;
  await insights
    .getByRole("button", { name: "Explore positions", exact: true })
    .click();
  assert.equal(report.mockAIRequests.length, beforeLayout);
  await insights
    .getByRole("button", { name: "Ask AI about positions", exact: true })
    .click();
  await insights
    .getByText("Review available floor space.", { exact: true })
    .waitFor();
  assert.equal(report.mockAIRequests.at(-1).action, "recommend-layout");
  assert.equal(
    JSON.stringify((await stored()).measurements["wc-001"]),
    savedBefore,
  );
  await p.screenshot({ path: dir + "/rotation-insights.png", fullPage: true });
  mark(
    "2D rotation updates status, dimensions, top-view rotation and external-only overflow without saving; contextual explanation and layout capabilities retain consent and use fixture-only requests",
  );
  await go("/my-plan");
  const before = await stored();
  p.once("dialog", (d) => d.dismiss());
  await p
    .getByRole("button", {
      name: "Remove equipment: Lynx Lite 20-inch",
      exact: true,
    })
    .click();
  assert.equal(await p.locator(".simple-plan-item").count(), 2);
  p.once("dialog", (d) => d.accept());
  await p
    .getByRole("button", {
      name: "Remove equipment: Lynx Lite 20-inch",
      exact: true,
    })
    .click();
  await p.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem("ruang:plan:v1")).selected.length === 1,
  );
  assert.deepEqual((await stored()).selected, ["wf-001"]);
  assert.equal((await stored()).preferred, "wf-001");
  assert.deepEqual((await stored()).measurements, before.measurements);
  assert.equal(await p.locator(".simple-plan-item").count(), 1);
  for (const width of [320, 390, 1280]) {
    await p.setViewportSize({ width, height: 900 });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: dir + "/my-plan.png", fullPage: true });
  await go("/report?equipment=wc-001");
  assert.equal(await p.locator(".report-item").count(), 0);
  mark(
    "Confirmed icon removal changes one saved selection only, keeps other records/preferences and invalidates removed-item report access; mobile/desktop layouts fit",
  );
  assert.deepEqual(report.unexpectedAPI, []);
  assert.deepEqual(report.errors, []);
  await writeFile(dir + "/report.json", JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
