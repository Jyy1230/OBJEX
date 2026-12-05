/** Focused media/lifecycle checks. No GLB/AI/AR regression calls or external services. */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://127.0.0.1:3000",
  dir = process.env.RUANG_TEST_ARTIFACT_DIR ?? "/tmp/ruang-report-pdf";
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

const { createRequire } = await import("node:module");
const require = createRequire(import.meta.url);
const { equipment } = require("../src/features/planning/catalogue.ts");
const {
  catalogueMeasurements,
} = require("../src/features/planning/default-measurements.ts");
const { recordFootprint } = require("../src/features/spatial/footprint.ts");
const cases = equipment.map((item) => {
  const m = {
    ...catalogueMeasurements(item.id),
    roomWidth: 300,
    roomDepth: 400,
    source: "Supplier specifications reviewed by user",
    sourceDate: "2026-12-06",
  };
  return {
    id: item.id,
    name: item.name,
    measurements: m.width && m.depth ? recordFootprint(m) : m,
  };
});
const plan = {
  version: 2,
  selected: cases.map((x) => x.id),
  measurements: Object.fromEntries(cases.map((x) => [x.id, x.measurements])),
  checklist: [],
  customEquipment: {},
  doorways: {},
  optional: {},
  preparation: {},
};
const files = [];
const api = [];
try {
  for (const [device, options] of [
    [
      "mobile",
      { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    ],
    ["desktop", { viewport: { width: 1280, height: 900 } }],
  ]) {
    const c = await context(options);
    await c.addInitScript((plan) => {
      if (!localStorage.getItem("ruang:plan:v1"))
        localStorage.setItem("ruang:plan:v1", JSON.stringify(plan));
    }, plan);
    const p = await c.newPage();
    p.on("request", (r) => {
      if (r.url().includes("/api/")) api.push(r.url());
    });
    p.on("pageerror", (e) => report.errors.push(e.message));
    for (const item of cases) {
      await p.goto(base + "/report?equipment=" + item.id);
      await p.locator(".preparation-report").waitFor();
      assert.equal(
        await p.locator(".equipment-print-report").isVisible(),
        false,
      );
      assert.ok(
        await p
          .getByRole("button", { name: "Print / Save as PDF", exact: true })
          .isVisible(),
      );
      // Exercise the actual export button without opening an OS dialog in headless CI.
      await p.evaluate(() => {
        window.print = () => {
          window.__printInvoked = true;
        };
      });
      await p
        .getByRole("button", { name: "Print / Save as PDF", exact: true })
        .click();
      await p.waitForFunction(() => window.__printInvoked === true);
      await p.emulateMedia({ media: "print" });
      const sheet = p.locator(".equipment-print-report");
      assert.ok(await sheet.isVisible());
      for (const selector of [
        ".app-header-bar",
        ".app-footer",
        ".skip-link",
        "nav",
        ".preparation-report",
        ".preparation-export",
      ]) {
        for (const el of await p.locator(selector).all())
          assert.equal(
            await el.isVisible(),
            false,
            selector + " should be hidden",
          );
      }
      assert.equal(
        await sheet.locator("button,input,select,textarea,details").count(),
        0,
      );
      assert.equal(await sheet.locator('img[src="/logo.svg"]').count(), 1);
      assert.equal(await sheet.locator("h1").textContent(), item.name);
      await p.evaluate(() => document.fonts.ready);
      await sheet
        .locator("img")
        .evaluateAll((es) =>
          Promise.all(es.map((e) => e.decode().catch(() => undefined))),
        );
      const filename = device + "-" + item.id + ".pdf";
      await p.pdf({
        path: dir + "/" + filename,
        format: "A4",
        preferCSSPageSize: true,
        printBackground: true,
        displayHeaderFooter: false,
      });
      files.push({ filename, id: item.id, name: item.name, expectLink: true });
      await p.emulateMedia({ media: "screen" });
    }
    // Print must stay A4 at all accessibility sizes, even with a shortfall.
    await p.goto(base + "/report?equipment=wc-001");
    await p.locator(".preparation-report").waitFor();
    await p.evaluate(() => {
      const p = JSON.parse(localStorage.getItem("ruang:plan:v1"));
      p.measurements["wc-001"] = {
        width: 66,
        depth: 100,
        roomWidth: 55,
        roomDepth: 55,
        footprintCheck: "[66,100,55,55]",
        source: "User measured",
      };
      localStorage.setItem("ruang:plan:v1", JSON.stringify(p));
    });
    for (const size of ["large", "xlarge"]) {
      await p.reload();
      await p.locator(".preparation-report").waitFor();
      await p.evaluate(
        (size) => (document.documentElement.dataset.textSize = size),
        size,
      );
      await p.emulateMedia({ media: "print" });
      await p
        .locator(".equipment-print-report img")
        .evaluateAll((es) =>
          Promise.all(es.map((e) => e.decode().catch(() => undefined))),
        );
      const filename = device + "-shortfall-" + size + ".pdf";
      await p.pdf({
        path: dir + "/" + filename,
        format: "A4",
        preferCSSPageSize: true,
        printBackground: true,
        displayHeaderFooter: false,
      });
      files.push({
        filename,
        id: "wc-001",
        name: "Lynx Lite 20-inch",
        expectLink: true,
        status: "Does not fit",
      });
      await p.emulateMedia({ media: "screen" });
    }
    // A source-less custom saved item must not invent a fit, supplier or price.
    await p.evaluate(() => {
      const p = JSON.parse(localStorage.getItem("ruang:plan:v1"));
      p.selected.push("user-11111111-1111-4111-8111-111111111111");
      p.customEquipment["user-11111111-1111-4111-8111-111111111111"] = {
        id: "user-11111111-1111-4111-8111-111111111111",
        name: "Custom equipment without measurements",
        category: "Other",
        custom: true,
      };
      p.measurements["user-11111111-1111-4111-8111-111111111111"] = {};
      localStorage.setItem("ruang:plan:v1", JSON.stringify(p));
    });
    await p.goto(
      base + "/report?equipment=user-11111111-1111-4111-8111-111111111111",
    );
    await p.locator(".preparation-report").waitFor();
    await p.emulateMedia({ media: "print" });
    const filename = device + "-custom-missing.pdf";
    await p.pdf({
      path: dir + "/" + filename,
      format: "A4",
      preferCSSPageSize: true,
      printBackground: true,
      displayHeaderFooter: false,
    });
    files.push({
      filename,
      id: "user-11111111-1111-4111-8111-111111111111",
      name: "Custom equipment without measurements",
      expectLink: false,
      status: "Not checked",
    });
    await p.emulateMedia({ media: "screen" });
    // A genuinely longer saved AI section may continue, without a footer-only page.
    const currentPlan = await p.evaluate(() =>
      JSON.parse(localStorage.getItem("ruang:plan:v1")),
    );
    const { equipmentFingerprint } = require("../src/features/ai/local.ts");
    const state = { observations: {}, summaries: {} };
    state.summaries["wc-001"] = {
      fingerprint: equipmentFingerprint(
        require("../src/features/spatial/store.ts").migratePlan(currentPlan),
        state,
        "wc-001",
      ),
      model: "offline-fixture",
      createdAt: new Date().toISOString(),
      data: {
        overview:
          "Review the recorded measurements with your supplier and discuss equipment placement in the intended room. ".repeat(
            4,
          ),
        findings: [],
        issues: [],
        steps: Array.from({ length: 3 }, () =>
          "Review the planned position and the surrounding furniture with your supplier before making arrangements. ".repeat(
            4,
          ),
        ),
        supplierQuestions: [],
        careTeamQuestions: [],
        missing: [],
      },
    };
    await p.evaluate(
      (state) => localStorage.setItem("ruang:ai:v1", JSON.stringify(state)),
      state,
    );
    await p.goto(base + "/report?equipment=wc-001");
    await p.locator(".preparation-report").waitFor();
    await p.locator(".report-ai-summary").waitFor();
    await p.emulateMedia({ media: "print" });
    const longFilename = device + "-saved-summary.pdf";
    await p.pdf({
      path: dir + "/" + longFilename,
      format: "A4",
      preferCSSPageSize: true,
      printBackground: true,
      displayHeaderFooter: false,
    });
    files.push({
      filename: longFilename,
      id: "wc-001",
      name: "Lynx Lite 20-inch",
      expectLink: true,
      allowMultiple: true,
    });
    await c.close();
  }
  assert.deepEqual(api, []);
  assert.deepEqual(report.errors, []);
  await writeFile(dir + "/manifest.json", JSON.stringify(files, null, 2));
  console.log(
    "PASS: Generated " +
      files.length +
      " actual PDFs from mobile and desktop layouts; controls excluded, one logo, export button works, no API calls.",
  );
} finally {
  await browser.close();
}
