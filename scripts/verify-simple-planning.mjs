import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://127.0.0.1:3073";
const dir = process.env.RUANG_TEST_ARTIFACT_DIR ?? "/tmp/ruang-simple-planning";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const report = { checks: [], errors: [], apiRequests: [] };
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  if (process.env.RUANG_TEST_FETCH_PROXY === "true")
    await context.route(base + "/**", async (route) => {
      const request = route.request();
      if (request.method() !== "GET" || request.url().includes("/api/")) {
        report.apiRequests.push(request.url());
        return route.abort();
      }
      const headers = { ...request.headers() };
      for (const key of [
        "host",
        "connection",
        "accept-encoding",
        "content-length",
      ])
        delete headers[key];
      const response = await fetch(request.url(), {
        headers,
        redirect: "manual",
      });
      const resultHeaders = Object.fromEntries(response.headers);
      delete resultHeaders["content-encoding"];
      delete resultHeaders["content-length"];
      await route.fulfill({
        status: response.status,
        headers: resultHeaders,
        body: Buffer.from(await response.arrayBuffer()),
      });
    });
  await context.route("**/api/**", (route) => {
    report.apiRequests.push(route.request().url());
    return route.abort();
  });
  const p = await context.newPage();
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => report.errors.push(e.message));
  const goto = async (path) => {
    const response = await p.goto(base + path);
    assert.equal(response.status(), 200);
    await p.locator("main h1").waitFor();
  };
  const mark = (text) => {
    report.checks.push(text);
    console.log(text);
  };
  const value = (name, v) => p.locator(`input[name="${name}"][value="${v}"]`);
  const choose = async (name, v) => {
    await p
      .locator("label.illustrated-choice")
      .filter({ has: value(name, v) })
      .click();
    assert.ok(await value(name, v).isChecked());
  };
  const stored = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("ruang:plan:v1")));
  const seed = {
    version: 2,
    selected: ["bed-003"],
    measurements: {
      "bed-003": {
        width: 90,
        depth: 200,
        roomWidth: 300,
        roomDepth: 350,
        confirmed: true,
        mode: "basic",
        orientation: "auto",
        source: "Manual focused test",
      },
    },
    doorways: {},
    checklist: [],
    customEquipment: {},
    optional: {},
    preparation: {},
  };
  await goto("/equipment");
  await p.evaluate(
    (data) => localStorage.setItem("ruang:plan:v1", JSON.stringify(data)),
    seed,
  );
  await goto("/space-fit?equipment=bed-003&step=access&resume=true");
  await value("planning-mode", "basic").waitFor({ state: "attached" });
  assert.ok(await value("planning-mode", "basic").isChecked());
  assert.ok(await value("equipment-orientation", "auto").isChecked());
  await choose("planning-mode", "advanced");
  for (const [side, n, purpose] of [
    ["Left side", 10, "Caregiver access"],
    ["Right side", 20, "Patient transfer area"],
    ["Front", 30, "Walking space"],
    ["Back", 40, "Equipment access"],
  ]) {
    const field = p.getByRole("spinbutton", {
      name: `${side} extra space (cm)`,
      exact: true,
    });
    assert.equal(await field.inputValue(), "");
    await field.fill(String(n));
    await p
      .getByRole("combobox", {
        name: `${side}: What is this space for?`,
        exact: true,
      })
      .selectOption(purpose);
  }
  assert.equal(
    await p
      .getByRole("checkbox", {
        name: "I reviewed the extra space on all four sides.",
      })
      .isChecked(),
    false,
  );
  await p
    .getByRole("button", { name: "Check fit & save", exact: true })
    .click();
  await p
    .getByRole("alert")
    .filter({ hasText: /confirm/i })
    .waitFor();
  await p
    .getByRole("checkbox", {
      name: "I reviewed the extra space on all four sides.",
    })
    .check();
  await p
    .getByRole("spinbutton", {
      name: "Left side extra space (cm)",
      exact: true,
    })
    .fill("-1");
  assert.equal(
    await p
      .getByRole("checkbox", {
        name: "I reviewed the extra space on all four sides.",
      })
      .isChecked(),
    false,
  );
  await p
    .getByRole("button", { name: "Check fit & save", exact: true })
    .click();
  await p.getByRole("alert").filter({ hasText: "0 to 10,000" }).waitFor();
  await p
    .getByRole("spinbutton", {
      name: "Left side extra space (cm)",
      exact: true,
    })
    .fill("10");
  await p
    .getByRole("checkbox", {
      name: "I reviewed the extra space on all four sides.",
    })
    .check();
  await choose("equipment-orientation", "original");
  await value("equipment-orientation", "original").focus();
  await p.keyboard.press("ArrowRight");
  assert.ok(await value("equipment-orientation", "rotated").isChecked());
  assert.equal(
    await p.locator('input[name="equipment-orientation"]').count(),
    3,
  );
  for (const width of [320, 390, 1280]) {
    await p.setViewportSize({ width, height: 900 });
    const metrics = await p
      .locator(".illustrated-choice")
      .evaluateAll((els) =>
        els.map((el) => ({
          height: el.getBoundingClientRect().height,
          width: el.getBoundingClientRect().width,
        })),
      );
    assert.ok(metrics.every((m) => m.height >= 48 && m.width > 0));
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `Overflow at ${width}`,
    );
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: dir + "/extra-space-mobile.png", fullPage: true });
  await p
    .getByRole("button", { name: "Check fit & save", exact: true })
    .click();
  await p.waitForURL(/step=results/);
  const saved = (await stored()).measurements["bed-003"];
  assert.equal(saved.mode, "advanced");
  assert.equal(saved.orientation, "rotated");
  assert.equal(saved.allowances.rear.value, 40);
  assert.equal(saved.allowances.rear.purpose, "Equipment access");
  assert.equal(saved.allowances.left.purpose, "Caregiver access");
  assert.equal(saved.source, "Manual focused test");
  assert.equal(saved.confirmed, true);
  mark(
    "Mobile/desktop choices, keyboard navigation, empty side inputs, confirmation reset, validation and unchanged saved enums",
  );
  await goto("/doorway?equipment=bed-003");
  await value("transport-arrangement", "assembled").waitFor({
    state: "attached",
  });
  await p
    .getByRole("spinbutton", {
      name: "Clear doorway opening (cm)",
      exact: true,
    })
    .fill("80");
  const transport = p.getByRole("spinbutton", {
    name: "Actual width during transport (cm)",
    exact: true,
  });
  const confirmed = p.getByRole("checkbox", {
    name: /I confirmed the doorway width/,
  });
  for (const arrangement of ["assembled", "folded", "disassembled", "custom"]) {
    await choose("transport-arrangement", arrangement);
    assert.equal(await transport.inputValue(), "");
    assert.equal(await confirmed.isChecked(), false);
    if (arrangement === "disassembled")
      await p
        .getByText("Use the width of the relevant pieces", { exact: false })
        .waitFor();
    await transport.fill("90");
    await confirmed.check();
  }
  await p
    .getByRole("spinbutton", {
      name: "Extra space for handling (optional, cm)",
      exact: true,
    })
    .fill("5");
  await p.getByRole("button", { name: "Check & save", exact: true }).click();
  await p
    .getByRole("heading", { name: "15 cm shortfall", exact: true })
    .waitFor();
  assert.equal((await stored()).doorways["bed-003"].configuration, "custom");
  mark(
    "All four transport enums reset stale widths/confirmation; actual 80 vs 90 + 5 retains 15 cm shortfall",
  );
  await p
    .getByRole("button", { name: "Edit measurements", exact: true })
    .click();
  await value("transport-arrangement", "custom").waitFor({ state: "attached" });
  const before = JSON.stringify((await stored()).doorways["bed-003"]);
  await choose("transport-arrangement", "unknown");
  assert.equal(await transport.isDisabled(), true);
  assert.equal(await confirmed.isDisabled(), true);
  assert.equal(JSON.stringify((await stored()).doorways["bed-003"]), before);
  await p
    .getByRole("spinbutton", {
      name: "Clear doorway opening (cm)",
      exact: true,
    })
    .fill("10001");
  await p
    .getByRole("button", { name: "Save as unfinished & continue", exact: true })
    .click();
  await p.getByRole("alert").filter({ hasText: "10,000" }).waitFor();
  await p
    .getByRole("spinbutton", {
      name: "Clear doorway opening (cm)",
      exact: true,
    })
    .fill("80");
  await p.screenshot({ path: dir + "/doorway-mobile.png", fullPage: true });
  await p
    .getByRole("button", { name: "Save as unfinished & continue", exact: true })
    .click();
  await p.waitForURL(/my-plan/);
  const unfinished = (await stored()).doorways["bed-003"];
  assert.equal(unfinished.configuration, undefined);
  assert.equal(unfinished.transportWidth, undefined);
  assert.equal(unfinished.confirmed, false);
  assert.equal(unfinished.doorwayWidth, 80);
  assert.equal(unfinished.extra, 5);
  assert.notEqual((await stored()).optional["bed-003"]?.doorway, "na");
  await goto("/doorway?equipment=bed-003&resume=true");
  assert.ok(await value("transport-arrangement", "unknown").isChecked());
  mark(
    "Unknown choice does not autosave; explicit save retains optional measurements and resumes unfinished, without N/A or completion",
  );
  await goto("/space-fit?equipment=bed-003&step=equipment");
  await p
    .getByRole("button", { name: "Continue to room size", exact: true })
    .waitFor();
  assert.equal(
    await p
      .getByRole("checkbox", {
        name: /I confirmed the physical equipment width/,
      })
      .isChecked(),
    false,
  );
  // Saved physical measurements must only restore through explicit resume.
  assert.notEqual(
    await p
      .getByRole("spinbutton", {
        name: "Equipment width (cm)",
        exact: true,
      })
      .inputValue(),
    "90",
  );
  mark(
    "Fresh check keeps supplier defaults unconfirmed rather than restoring saved measurements",
  );
  assert.deepEqual(report.apiRequests, []);
  assert.deepEqual(report.errors, []);
  await writeFile(dir + "/report.json", JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
