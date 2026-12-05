import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://127.0.0.1:3074";
const dir = process.env.RUANG_TEST_ARTIFACT_DIR ?? "/tmp/ruang-footprint-mvp";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const report = { checks: [], errors: [], api: [] };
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
      const response = await fetch(req.url(), { headers, redirect: "manual" });
      const h = Object.fromEntries(response.headers);
      delete h["content-encoding"];
      delete h["content-length"];
      await route.fulfill({
        status: response.status,
        headers: h,
        body: Buffer.from(await response.arrayBuffer()),
      });
    });
  await c.route("**/api/**", (r) => {
    report.api.push(r.request().url());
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
  const noObsolete = async () => {
    assert.equal(await p.locator('a[href^="/doorway"]').count(), 0);
    assert.equal(
      await p
        .locator(
          'input[name="planning-mode"],input[name="equipment-orientation"],.extra-space-cards',
        )
        .count(),
      0,
    );
  };
  const overflow = async () =>
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Horizontal overflow",
    );
  await go("/space-fit?equipment=wf-001");
  await p.getByRole("button", { name: "Continue", exact: true }).waitFor();
  assert.equal(await p.getByRole("checkbox").count(), 0);
  assert.equal(await p.locator(".progress-stepper button:disabled").count(), 2);
  assert.equal(
    await p
      .getByRole("spinbutton", { name: "Equipment width (cm)", exact: true })
      .inputValue(),
    "58",
  );
  assert.equal(
    await p
      .getByRole("navigation", { name: "Space check steps" })
      .locator("li")
      .count(),
    3,
  );
  await p.getByRole("button", { name: "Continue", exact: true }).click();
  await p
    .getByRole("heading", { name: "Measure the space at home", exact: true })
    .waitFor();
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
  const stepper = await p
    .locator(".progress-stepper ol")
    .evaluate((el) => ({
      width: el.getBoundingClientRect().width,
      children: [...el.children].map((x) => x.getBoundingClientRect().width),
    }));
  assert.ok(
    stepper.children.every((w) => Math.abs(w * 3 - stepper.width) < 2),
    "Three evenly spaced progress steps",
  );
  assert.match(
    await p.locator(".remaining-space").innerText(),
    /2 cm remaining in width.*7 cm remaining in length/,
  );
  assert.equal(await stored(), null);
  await p.evaluate(() => scrollTo(0, 0));
  const box = await p.locator(".fit-verdict").boundingBox();
  assert.ok(box.y + box.height < 744, "Verdict is visible without scrolling");
  await noObsolete();
  await overflow();
  assert.equal(
    await p
      .locator(".simple-spatial-diagram image")
      .first()
      .getAttribute("href"),
    "/images/top-view/wf-001.webp",
  );
  assert.equal(
    await p
      .getByRole("link", { name: "See it in your room", exact: true })
      .getAttribute("href"),
    "/preview?equipment=wf-001",
  );
  await p.screenshot({ path: dir + "/fits-mobile.png", fullPage: true });
  await p.getByRole("button", { name: "Save to My Plan", exact: true }).click();
  const initial = await stored();
  assert.equal(initial.measurements["wf-001"].confirmed, false);
  assert.ok(initial.measurements["wf-001"].footprintCheck);
  assert.match(initial.measurements["wf-001"].source, /supplier research/);
  mark(
    "Three-step mobile flow, source dimensions without verification checkbox, visible fit result, 2/7 cm remaining, explicit save and matching model thumbnail",
  );
  await p
    .getByRole("button", { name: "Edit measurements", exact: true })
    .click();
  await p
    .getByRole("spinbutton", { name: "Equipment width (cm)", exact: true })
    .fill("100");
  await p
    .getByRole("spinbutton", { name: "Equipment length (cm)", exact: true })
    .fill("120");
  await p.getByRole("button", { name: "Continue", exact: true }).click();
  await p
    .getByRole("button", { name: "Check if it fits", exact: true })
    .click();
  await p.getByRole("heading", { name: "Does not fit", exact: true }).waitFor();
  assert.match(
    await p.locator(".remaining-space").innerText(),
    /40 cm more width needed.*60 cm more length needed/,
  );
  assert.equal((await stored()).measurements["wf-001"].width, 58);
  await p.screenshot({ path: dir + "/nonfit-mobile.png", fullPage: true });
  mark(
    "Non-fit uses one evaluated position, positive shortfall labels and no implicit overwrite of saved plan",
  );
  // Internal navigation to comparison reuses the current session room, while changes stay comparison-only.
  await p
    .getByRole("link", { name: "Compare other equipment", exact: true })
    .click();
  await p.getByRole("combobox", { name: "Option A", exact: true }).waitFor();
  await p.getByText("Edit room size", { exact: true }).click();
  assert.equal(
    await p
      .getByRole("spinbutton", {
        name: "Comparison room width (cm)",
        exact: true,
      })
      .inputValue(),
    "60",
  );
  await p
    .getByRole("combobox", { name: "Equipment category", exact: true })
    .selectOption("Wheelchairs");
  await p
    .getByRole("combobox", { name: "Option A", exact: true })
    .selectOption("wc-001");
  await p
    .getByRole("combobox", { name: "Option B", exact: true })
    .selectOption("lew-01");
  await p
    .getByRole("spinbutton", {
      name: "Comparison room width (cm)",
      exact: true,
    })
    .fill("200");
  await p
    .getByRole("spinbutton", {
      name: "Comparison room length (cm)",
      exact: true,
    })
    .fill("250");
  assert.ok(
    await p
      .getByRole("button", { name: "Compare options", exact: true })
      .isDisabled(),
  );
  const bDetails = p
    .locator(".comparison-selectors > section")
    .nth(1)
    .locator("details");
  await bDetails.locator("summary").click();
  await p
    .getByRole("spinbutton", { name: "Option B width (cm)", exact: true })
    .fill("70");
  await p
    .getByRole("spinbutton", { name: "Option B length (cm)", exact: true })
    .fill("80");
  await p.getByRole("button", { name: "Compare options", exact: true }).click();
  await p.locator(".equipment-comparison-table").waitFor();
  assert.match(
    await p.locator(".equipment-comparison-table").innerText(),
    /Fit status/,
  );
  assert.equal(
    await p
      .locator(".equipment-comparison-table tbody tr")
      .first()
      .getByText("Fits", { exact: true })
      .count(),
    2,
  );
  const beforeChoice = JSON.stringify((await stored()).measurements);
  await p.getByRole("button", { name: "Choose Option B", exact: true }).click();
  assert.equal((await stored()).preferred, "lew-01");
  assert.equal(JSON.stringify((await stored()).measurements), beforeChoice);
  for (const width of [320, 390, 1280]) {
    await p.setViewportSize({ width, height: 900 });
    await overflow();
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: dir + "/comparison-mobile.png", fullPage: true });
  await noObsolete();
  mark(
    "Comparison reuses room, validates missing model-free dimensions, compares two products at identical room size, saves preference without changing individual checks; 320/390/1280px fit",
  );
  await go("/my-plan");
  assert.equal(await p.getByRole("progressbar").count(), 0);
  await p.getByText("Fits", { exact: true }).first().waitFor();
  await noObsolete();
  await overflow();
  await go("/report");
  assert.equal(await p.getByRole("progressbar").count(), 0);
  await p
    .locator(".preparation-report .fit-badge")
    .filter({ hasText: "Fits" })
    .first()
    .waitFor();
  assert.equal(
    await p
      .getByRole("button", { name: "Print / Save as PDF", exact: true })
      .count(),
    1,
  );
  assert.equal(
    await p
      .getByRole("button", { name: "Download summary", exact: true })
      .count(),
    1,
  );
  assert.equal(
    await p.getByRole("button", { name: "Copy summary", exact: true }).count(),
    1,
  );
  await noObsolete();
  mark(
    "My Plan/report agree with saved result, show simple statuses, retain copy/download/print and remove obsolete progress/tasks",
  );
  // Legacy advanced record is kept, never silently relabelled as a current footprint result.
  await p.evaluate(() => {
    const plan = JSON.parse(localStorage.getItem("ruang:plan:v1"));
    plan.measurements["wf-001"] = {
      ...plan.measurements["wf-001"],
      footprintCheck: undefined,
      mode: "advanced",
      allowances: { left: { value: 50, purpose: "Caregiver access" } },
    };
    plan.doorways = {
      "wf-001": {
        doorwayWidth: 30,
        transportWidth: 58,
        configuration: "assembled",
        confirmed: true,
      },
    };
    localStorage.setItem("ruang:plan:v1", JSON.stringify(plan));
  });
  await go("/space-fit?equipment=wf-001&resume=true&step=results");
  await p
    .getByRole("heading", { name: "Measurements needed", exact: true })
    .waitFor();
  assert.equal((await stored()).doorways["wf-001"].doorwayWidth, 30);
  await noObsolete();
  await go("/doorway?equipment=wf-001&resume=true");
  await p.waitForURL(/space-fit/);
  assert.equal(await p.locator(".transport-choices").count(), 0);
  assert.equal((await stored()).doorways["wf-001"].doorwayWidth, 30);
  await go("/space-fit?equipment=wf-001&step=access&resume=true");
  await p
    .getByRole("heading", { name: "Measure the space at home", exact: true })
    .waitFor();
  await p.locator(".room-ai-secondary > details > summary").click();
  await p
    .getByText(
      "Optional photo analysis. You still enter your own room measurements.",
      { exact: true },
    )
    .waitFor();
  await go("/space-fit?equipment=wf-001");
  await p.getByRole("button", { name: "Continue", exact: true }).waitFor();
  assert.equal(
    await p
      .getByRole("spinbutton", { name: "Equipment width (cm)", exact: true })
      .inputValue(),
    "58",
  );
  await p.getByRole("button", { name: "Continue", exact: true }).click();
  assert.equal(
    await p
      .getByRole("spinbutton", { name: "Room width (cm)", exact: true })
      .inputValue(),
    "",
  );
  mark(
    "Historical records retained with missing-current-check state; old Doorway/Access routes handled; room AI entry retained; reload resets unsaved room",
  );
  assert.deepEqual(report.api, []);
  assert.deepEqual(report.errors, []);
  await writeFile(dir + "/report.json", JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
