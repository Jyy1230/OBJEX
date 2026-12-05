/** Single-width, new-products-only integration smoke. No paid provider calls. */
import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://localhost:3000",
  dir = process.env.RUANG_TEST_ARTIFACT_DIR ?? "/tmp/ruang-additions-smoke";
const audit = JSON.parse(
  await readFile(
    new URL("../docs/model-audits/catalogue-v2.json", import.meta.url),
    "utf8",
  ),
);
const ids = ["bed-003", "bed-004", "h-001", "lew-01", "lew-02"],
  report = {
    errors: [],
    apiRequests: [],
    products: [],
    models: [],
    physicalDeviceVerified: false,
  };
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  headless: true,
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
try {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  ctx.on("page", (p) =>
    p.on("pageerror", (e) => report.errors.push(e.message)),
  );
  if (process.env.RUANG_TEST_FETCH_PROXY === "true")
    await ctx.route(base + "/**", async (route) => {
      const req = route.request();
      if (req.method() !== "GET" || req.url().includes("/api/")) {
        report.apiRequests.push(req.url());
        return route.abort();
      }
      const headers = { ...req.headers() };
      for (const key of [
        "host",
        "connection",
        "content-length",
        "accept-encoding",
      ])
        delete headers[key];
      const response = await fetch(req.url(), { headers, redirect: "manual" }),
        h = Object.fromEntries(response.headers);
      delete h["content-length"];
      delete h["content-encoding"];
      await route.fulfill({
        status: response.status,
        headers: h,
        body: Buffer.from(await response.arrayBuffer()),
      });
    });
  await ctx.route("**/api/**", (route) => {
    report.apiRequests.push(route.request().url());
    return route.abort();
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(20000);
  const goto = async (path) => {
    const r = await p.goto(base + path);
    assert.equal(r.status(), 200);
    await p.locator("main h1").waitFor();
  };
  const noOverflow = async () =>
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      ),
      false,
    );
  await goto("/equipment");
  assert.equal(await p.locator(".catalogue-grid .equipment-card").count(), 11);
  await p
    .getByRole("button", { name: "Patient Lifts / Hoists", exact: true })
    .click();
  assert.equal(await p.locator(".catalogue-grid .equipment-card").count(), 1);
  await p
    .getByRole("heading", {
      name: "iElder Electric Patient Lift Hoist with Sling",
      exact: true,
    })
    .waitFor();
  await noOverflow();
  for (const id of ids) {
    await goto("/equipment/" + id);
    await p.locator(".product-info").first().waitFor();
    assert.equal(
      await p.locator(".supplier-link").first().getAttribute("target"),
      "_blank",
    );
    await noOverflow();
    if (id === "bed-003" || id === "bed-004") {
      await p.waitForFunction(
        () => document.querySelector("model-viewer")?.loaded,
        null,
        { timeout: 90000 },
      );
      const actual = await p
        .locator("model-viewer")
        .evaluate((m) => ({
          d: m.getDimensions(),
          scale: m.scale,
          ar: m.getAttribute("ar-scale"),
          placement: m.getAttribute("ar-placement"),
          ios: m.getAttribute("ios-src"),
          src: m.src,
        }));
      const expected = audit.find((x) => x.id === id).dimensionsMetres;
      assert.ok(
        [actual.d.x, actual.d.y, actual.d.z].every(
          (n, i) => Math.abs(n - expected[i]) < 0.002,
        ),
      );
      assert.equal(actual.scale, "1 1 1");
      assert.equal(actual.ar, "fixed");
      assert.equal(actual.placement, "floor");
      assert.ok(actual.ios.endsWith(id + ".usdz"));
      assert.ok(actual.src.endsWith(id + ".glb"));
      await p
        .getByText("Model footprint matched · pose-specific overall height", {
          exact: false,
        })
        .first()
        .waitFor();
      report.models.push({ id, ...actual });
      await p.screenshot({ path: dir + "/" + id + "-390.png", fullPage: true });
    } else {
      assert.equal(await p.locator("model-viewer").count(), 0);
      await goto("/preview?equipment=" + id);
      await p
        .getByRole("heading", { name: "3D preview unavailable", exact: true })
        .waitFor();
      assert.equal(await p.locator("model-viewer").count(), 0);
    }
    await goto("/space-fit?equipment=" + id);
    const input = p.getByLabel("Equipment width (cm)", { exact: true });
    await input.waitFor();
    assert.equal(
      await input.inputValue(),
      id.startsWith("bed") ? "100" : id === "h-001" ? "62.5" : "",
    );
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
    await noOverflow();
    report.products.push(id);
  }
  await goto("/space-fit?equipment=bed-003");
  await p
    .getByLabel("I confirmed the physical equipment width and depth", {
      exact: false,
    })
    .check();
  await p
    .getByRole("button", { name: "Continue to room size", exact: true })
    .click();
  await p.getByLabel("Available floor width (cm)", { exact: true }).fill("200");
  await p.getByLabel("Available floor depth (cm)", { exact: true }).fill("300");
  await p
    .getByRole("button", { name: "Continue to access space", exact: true })
    .click();
  await p.getByText("Advanced", { exact: true }).click();
  for (const side of ["Left", "Right", "Front", "Rear"])
    await p.getByLabel(side + " allowance (cm)", { exact: true }).fill("10");
  await p
    .getByLabel("I entered and reviewed all four selected allowances.", {
      exact: true,
    })
    .check();
  await p
    .getByRole("button", { name: "Check fit & save", exact: true })
    .click();
  await p.getByRole("heading", { name: "Space check", exact: true }).waitFor();
  assert.equal(
    await p.evaluate(
      () =>
        JSON.parse(localStorage.getItem("ruang:plan:v1")).measurements[
          "bed-003"
        ].mode,
    ),
    "advanced",
  );
  await goto("/compare?equipment=bed-003&resume=true");
  await p
    .getByRole("button", { name: "Change equipment", exact: true })
    .nth(1)
    .click();
  await p
    .getByRole("combobox", { name: "Option 2", exact: true })
    .selectOption("bed-004");
  await p.getByRole("button", { name: "Compare options", exact: true }).click();
  await p
    .getByRole("heading", { name: "Compare your options", exact: true })
    .waitFor();
  assert.equal(await p.getByTestId("compare-option-card").count(), 2);
  await noOverflow();
  for (const id of ["bed-003", "bed-004"])
    for (const ext of ["glb", "usdz"]) {
      const response = await fetch(`${base}/models/catalogue/v2/${id}.${ext}`, {
        headers: { Range: "bytes=0-31" },
      });
      assert.equal(response.status, 206);
      assert.match(
        response.headers.get("content-type"),
        ext === "glb" ? /model\/gltf-binary/ : /model\/vnd.usdz\+zip/,
      );
      assert.equal((await response.arrayBuffer()).byteLength, 32);
    }
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.apiRequests, []);
  console.log("PASS new catalogue integration " + JSON.stringify(report));
} finally {
  await browser.close();
  await writeFile(dir + "/results.json", JSON.stringify(report, null, 2));
}
