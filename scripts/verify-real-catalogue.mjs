import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://localhost:3000",
  dir = process.env.RUANG_TEST_ARTIFACT_DIR;
const expected = {
  "wc-001": [0.66, 0.94, 1],
  "wf-001": [0.58, 0.88, 0.53],
  "cc-001": [0.47, 0.94, 0.7],
};
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  headless: true,
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
const report = {
  errors: [],
  posts: [],
  models: [],
  widths: [],
  nativeProtocolChecks: [],
  physicalDeviceVerified: false,
};
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(25000);
  p.on("pageerror", (e) => report.errors.push(e.message));
  let glbRequests = 0;
  p.on("request", (r) => {
    if (r.url().includes(".glb")) glbRequests++;
    if (r.method() === "POST") report.posts.push(r.url());
  });
  await p.route("**/api/**", (r) => r.abort());
  if (dir) await mkdir(dir, { recursive: true });
  await p.goto(base + "/equipment");
  await p.getByRole("heading", { name: "Equipment", exact: true }).waitFor();
  assert.equal(await p.locator(".catalogue-grid .equipment-card").count(), 6);
  assert.equal(await p.locator("model-viewer").count(), 0);
  assert.equal(glbRequests, 0);
  await p.getByRole("button", { name: "Wheelchairs", exact: true }).click();
  assert.equal(await p.locator(".catalogue-grid .equipment-card").count(), 2);
  await p
    .getByRole("heading", { name: "Lynx Lite 20-inch", exact: true })
    .waitFor();
  await p
    .getByRole("heading", { name: "Foxwheel Cabin", exact: true })
    .waitFor();
  await p.getByRole("button", { name: "All", exact: true }).click();
  for (const width of [320, 375, 390, 430, 768, 1280]) {
    await p.setViewportSize({ width, height: 844 });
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
    await p.screenshot({ path: dir + "/catalogue-390.png", fullPage: true });
  await p.goto(base + "/equipment/wc-001");
  await p.waitForFunction(
    () => document.querySelector("model-viewer")?.loaded,
    {},
    { timeout: 90000 },
  );
  const v = p.locator("model-viewer");
  assert.equal(await v.getAttribute("ar-scale"), "fixed");
  assert.match(await v.getAttribute("ios-src"), /wc-001.usdz$/);
  assert.equal(
    await p
      .getByRole("button", { name: "View in your room", exact: true })
      .isDisabled(),
    true,
  );
  const before = await v.evaluate((m) => m.getDimensions());
  await p.getByRole("button", { name: "Zoom in", exact: true }).click();
  await p.getByRole("button", { name: "Zoom out", exact: true }).click();
  await p.getByRole("button", { name: "Auto-rotate off", exact: true }).click();
  assert.equal(await v.evaluate((m) => m.autoRotate), true);
  await p.getByRole("button", { name: "Reset view", exact: true }).click();
  assert.equal(await v.evaluate((m) => m.autoRotate), false);
  assert.deepEqual(await v.evaluate((m) => m.getDimensions()), before);
  await p.getByRole("button", { name: "Add to My Plan", exact: true }).click();
  let m = await p.evaluate(
    () =>
      JSON.parse(localStorage.getItem("ruang:plan:v1")).measurements["wc-001"],
  );
  assert.equal(m.width, 66);
  assert.equal(m.depth, 100);
  assert.equal(m.height, 94);
  assert.equal(m.confirmed, false);
  assert.match(m.source, /supplier research/);
  await p
    .getByRole("link", { name: "Plan with this equipment", exact: true })
    .click();
  await p
    .getByRole("heading", { name: "Equipment size", exact: true })
    .waitFor();
  assert.equal(
    await p.getByLabel("Equipment width (cm)", { exact: true }).inputValue(),
    "66",
  );
  assert.equal(
    await p
      .getByLabel("I confirmed the physical equipment width and depth", {
        exact: false,
      })
      .isChecked(),
    false,
  );
  await p
    .getByRole("button", { name: "Continue to room size", exact: true })
    .click();
  await p.locator("#main [role=alert]").first().waitFor();
  await p
    .getByLabel("I confirmed the physical equipment width and depth", {
      exact: false,
    })
    .check();
  await p
    .getByRole("button", { name: "Continue to room size", exact: true })
    .click();
  await p.getByLabel("Available floor width (cm)", { exact: true }).fill("60");
  await p.getByLabel("Available floor depth (cm)", { exact: true }).fill("97");
  await p
    .getByRole("button", { name: "Continue to access space", exact: true })
    .click();
  await p
    .getByRole("combobox", { name: "Orientation", exact: true })
    .selectOption("original");
  await p
    .getByRole("button", { name: "Check fit & save", exact: true })
    .click();
  await p.getByText("Footprint does not fit", { exact: true }).waitFor();
  await p.goto(base + "/space-fit?equipment=wc-002");
  assert.equal(
    await p.getByLabel("Equipment width (cm)", { exact: true }).inputValue(),
    "54",
  );
  assert.equal(
    await p.getByLabel("Equipment depth (cm)", { exact: true }).inputValue(),
    "87",
  );
  await p
    .getByLabel("I confirmed the physical equipment width and depth", {
      exact: false,
    })
    .check();
  await p
    .getByRole("button", { name: "Continue to room size", exact: true })
    .click();
  await p.getByLabel("Available floor width (cm)", { exact: true }).fill("60");
  await p.getByLabel("Available floor depth (cm)", { exact: true }).fill("97");
  await p
    .getByRole("button", { name: "Continue to access space", exact: true })
    .click();
  await p
    .getByRole("combobox", { name: "Orientation", exact: true })
    .selectOption("original");
  await p
    .getByRole("button", { name: "Check fit & save", exact: true })
    .click();
  await p.getByText("Footprint fits", { exact: true }).waitFor();
  await p.goto(base + "/compare?equipment=wc-001");
  await p
    .getByRole("button", { name: "Edit shared criteria", exact: true })
    .click();
  await p.getByLabel("Shared floor width (cm)", { exact: true }).fill("60");
  await p.getByLabel("Shared floor depth (cm)", { exact: true }).fill("97");
  await p
    .getByRole("combobox", { name: "Shared orientation rule", exact: true })
    .selectOption("original");
  await p
    .getByRole("button", { name: "Save shared criteria", exact: true })
    .click();
  await p.getByRole("button", { name: "Compare options", exact: true }).click();
  await p
    .getByRole("heading", { name: "Compare your options", exact: true })
    .waitFor();
  const cards = p.getByTestId("compare-option-card");
  await cards
    .nth(0)
    .getByText("Footprint does not fit", { exact: true })
    .waitFor();
  await cards.nth(1).getByText("Footprint fits", { exact: true }).waitFor();
  assert.match(await cards.nth(1).innerText(), /Foxwheel Cabin/);
  if (dir)
    await p.screenshot({ path: dir + "/comparison-390.png", fullPage: true });
  for (const id of ["bed-001", "bed-002", "wf-001"]) {
    await p.goto(base + "/space-fit?equipment=" + id);
    await p
      .getByRole("heading", { name: "Equipment size", exact: true })
      .waitFor();
    assert.equal(
      await p
        .getByLabel("Optional equipment height (cm)", { exact: true })
        .inputValue(),
      "",
    );
    assert.equal(
      await p
        .getByLabel("I confirmed the physical equipment width and depth", {
          exact: false,
        })
        .isChecked(),
      false,
    );
  }
  await p.goto(base + "/doorway?equipment=cc-001");
  await p
    .getByRole("heading", { name: "Doorway check", exact: true })
    .waitFor();
  assert.equal(
    await p
      .getByLabel("Equipment transport width (cm)", { exact: true })
      .inputValue(),
    "",
  );
  await p.goto(base + "/doorway?equipment=wc-001");
  assert.equal(
    await p
      .getByLabel("Equipment transport width (cm)", { exact: true })
      .inputValue(),
    "",
  );
  await p.goto(base + "/preview?equipment=bed-001");
  await p
    .getByRole("heading", { name: "3D preview unavailable", exact: true })
    .waitFor();
  assert.equal(await p.locator("model-viewer").count(), 0);
  for (const [id, dims] of Object.entries(expected)) {
    await p.goto(base + "/preview?equipment=" + id);
    await p.waitForFunction(
      () => document.querySelector("model-viewer")?.loaded,
      {},
      { timeout: 90000 },
    );
    const actual = await p
      .locator("model-viewer")
      .evaluate((m) => ({
        d: m.getDimensions(),
        scale: m.scale,
        ar: m.arScale,
        placement: m.arPlacement,
        src: m.src,
        ios: m.iosSrc,
      }));
    for (const [i, axis] of ["x", "y", "z"].entries())
      assert.ok(Math.abs(actual.d[axis] - dims[i]) < 0.00001);
    assert.equal(actual.scale, "1 1 1");
    assert.equal(actual.ar, "fixed");
    assert.equal(actual.placement, "floor");
    assert.match(actual.src, new RegExp(id + ".glb$"));
    assert.match(actual.ios, new RegExp(id + ".usdz$"));
    report.models.push({ id, ...actual });
    for (const ext of ["glb", "usdz"]) {
      const response = await p.request.get(
        base + `/models/catalogue/v1/${id}.${ext}`,
        { headers: { range: "bytes=0-31" } },
      );
      assert.equal(response.status(), 206);
      assert.equal(
        response.headers()["content-type"],
        ext === "glb" ? "model/gltf-binary" : "model/vnd.usdz+zip",
      );
    }
    if (id === "wf-001")
      await p
        .getByText(
          "Walking-frame height is an 88 cm model configuration, not a confirmed overall product height.",
          { exact: true },
        )
        .waitFor();
    if (dir)
      await p.screenshot({ path: dir + "/" + id + "-390.png", fullPage: true });
  }
  // Simulated native capability: inspect the real SDK's launch URLs without opening a native app.
  for (const platform of ["ios", "android"]) {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent:
        platform === "ios"
          ? "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
          : "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
    });
    await ctx.addInitScript(() => {
      const supports = DOMTokenList.prototype.supports;
      DOMTokenList.prototype.supports = function (token) {
        return token === "ar" ? true : supports.call(this, token);
      };
      HTMLAnchorElement.prototype.click = function () {
        window.__arLaunch = this.href;
      };
    });
    const mobile = await ctx.newPage();
    mobile.on("pageerror", (e) => report.errors.push(e.message));
    await mobile.goto(base + "/preview?equipment=wc-001");
    await mobile.waitForFunction(
      () =>
        document.querySelector("model-viewer")?.loaded &&
        document.querySelector("model-viewer")?.canActivateAR,
      {},
      { timeout: 90000 },
    );
    await mobile
      .getByRole("button", { name: "View in your room", exact: true })
      .click();
    await mobile.waitForFunction(() => Boolean(window.__arLaunch));
    const url = await mobile.evaluate(() => window.__arLaunch);
    if (platform === "ios") {
      assert.match(url, /wc-001.usdz#allowsContentScaling=0/);
      assert.ok(!url.startsWith("blob:"));
    } else {
      assert.match(url, /resizable=false/);
      assert.match(decodeURIComponent(url), /wc-001.glb/);
    }
    report.nativeProtocolChecks.push({ platform, url });
    await ctx.close();
  }
  // Old generic IDs retain their own name, measurements, preference and checkpoint.
  await p.goto(base);
  await p.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem("ruang:plan:v1"));
    raw.selected.push("wheelchair");
    raw.measurements.wheelchair = {
      width: 72,
      depth: 115,
      confirmed: true,
      source: "Legacy measured values",
    };
    raw.preferred = "wheelchair";
    localStorage.setItem("ruang:plan:v1", JSON.stringify(raw));
    localStorage.setItem("ruang:space-checkpoint:v1:wheelchair", "room");
  });
  await p.goto(base + "/my-plan?view=equipment&equipment=wheelchair");
  await p
    .getByRole("heading", { name: "Everyday wheelchair", exact: true })
    .waitFor();
  await p
    .getByRole("link", { name: "Choose a researched replacement", exact: true })
    .click();
  assert.equal(
    await p.evaluate(
      () =>
        JSON.parse(localStorage.getItem("ruang:plan:v1")).measurements
          .wheelchair.width,
    ),
    72,
  );
  assert.equal(
    await p.evaluate(() =>
      localStorage.getItem("ruang:space-checkpoint:v1:wheelchair"),
    ),
    "room",
  );
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.posts, []);
  console.log(
    "PASS real catalogue and fixed-scale configuration " +
      JSON.stringify(report),
  );
} finally {
  await browser.close();
  if (dir)
    await writeFile(
      dir + "/catalogue-results.json",
      JSON.stringify(report, null, 2),
    );
}
