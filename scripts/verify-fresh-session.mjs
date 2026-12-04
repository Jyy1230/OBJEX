import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://localhost:3000";
const dir = process.env.RUANG_TEST_ARTIFACT_DIR ?? "/tmp/ruang-fresh-session";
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
const report = { errors: [], posts: [], checks: [] };
const mark = (text) => {
  report.checks.push(text);
  console.log(text);
};
const customId = "user-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const savedPlan = {
  version: 2,
  selected: ["wc-001"],
  measurements: {
    "wc-001": {
      width: 72,
      depth: 106,
      confirmed: true,
      roomWidth: 333,
      roomDepth: 444,
      mode: "basic",
      source: "QA confirmed tape measure",
    },
    [customId]: { width: 61, depth: 99, confirmed: true },
  },
  doorways: {
    "wc-001": {
      doorwayWidth: 88,
      transportWidth: 72,
      extra: 5,
      configuration: "assembled",
      confirmed: true,
    },
  },
  scenario: {
    roomWidth: 777,
    roomDepth: 888,
    mode: "basic",
    orientation: "auto",
  },
  preferred: "wc-001",
  customEquipment: {
    [customId]: {
      id: customId,
      name: "QA saved custom chair",
      category: "Wheelchairs",
      notes: "Keep custom notes",
    },
  },
  checklist: ["saved legacy answer"],
  optional: {},
  preparation: { "wc-001": { delivery: true } },
};
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  if (process.env.RUANG_TEST_FETCH_PROXY === "true") {
    await context.route(base + "/**", async (route) => {
      const request = route.request();
      if (request.method() !== "GET" || request.url().includes("/api/")) {
        report.posts.push(request.url());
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
      const responseHeaders = Object.fromEntries(response.headers);
      delete responseHeaders["content-encoding"];
      delete responseHeaders["content-length"];
      await route.fulfill({
        status: response.status,
        headers: responseHeaders,
        body: Buffer.from(await response.arrayBuffer()),
      });
    });
  }
  context.on("page", (page) =>
    page.on("pageerror", (e) => report.errors.push(e.message)),
  );
  const p = await context.newPage();
  p.setDefaultTimeout(20000);
  await p.route("**/api/**", (r) => {
    report.posts.push(r.request().url());
    return r.abort();
  });
  const goto = async (path) => {
    await p.goto(base + path);
    await p.locator("main h1").waitFor();
  };
  const width = () => p.getByLabel("Equipment width (cm)", { exact: true });
  const confirmed = () =>
    p.getByLabel("I confirmed the physical equipment width and depth", {
      exact: false,
    });
  const catalogue = async () => {
    await p
      .getByRole("link", { name: "Equipment", exact: true })
      .last()
      .click();
    await p.getByRole("heading", { name: "Equipment", exact: true }).waitFor();
  };
  const product = async (name, plan = true) => {
    await p
      .getByRole("link")
      .filter({ has: p.getByRole("heading", { name, exact: true }) })
      .click();
    if (plan) {
      await p
        .getByRole("link", { name: "Plan with this equipment", exact: true })
        .click();
      await width().waitFor();
    }
  };
  await goto("/equipment");
  await p.evaluate(
    ({ plan, id }) => {
      localStorage.setItem("ruang:plan:v1", JSON.stringify(plan));
      localStorage.setItem(
        "ruang:ai:v1",
        JSON.stringify({
          observations: {
            "wc-001": {
              items: ["Saved observation"],
              confirmedAt: "2026-12-04",
            },
          },
        }),
      );
      localStorage.setItem("unrelated:test", "keep");
      for (const key of [
        "ruang:fit-draft:v1:wc-001",
        "ruang:doorway-draft:v1:wc-001",
        "ruang:comparison-draft:v1",
        "ruang:space-checkpoint:v1:wc-001",
      ])
        localStorage.setItem(
          key,
          JSON.stringify({ width: 999, roomWidth: 999 }),
        );
    },
    { plan: savedPlan, id: customId },
  );
  await goto("/my-plan#preparation-wc-001");
  await p
    .getByRole("heading", { name: "Preparation checklist", exact: true })
    .waitFor();
  assert.match(p.url(), /equipment=wc-001/);
  mark("legacy preparation bookmarks retain their explicit equipment context");
  await goto("/space-fit?equipment=wc-001&step=results");
  assert.equal(await width().inputValue(), "66");
  assert.equal(await confirmed().isChecked(), false);
  assert.match(
    await p.locator('button[aria-current="step"]').innerText(),
    /Equipment/,
  );
  assert.equal(
    await p.evaluate(() => localStorage.getItem("ruang:fit-draft:v1:wc-001")),
    null,
  );
  assert.deepEqual(
    await p.evaluate(() => JSON.parse(localStorage.getItem("ruang:plan:v1"))),
    savedPlan,
  );
  mark(
    "old temporary keys removed without changing saved plan or unrelated data; fresh step and supplier defaults",
  );
  await width().fill("67");
  await confirmed().check();
  await p
    .getByRole("button", { name: "Continue to room size", exact: true })
    .click();
  await p.getByLabel("Available floor width (cm)", { exact: true }).fill("210");
  await p.getByLabel("Available floor depth (cm)", { exact: true }).fill("310");
  await p
    .getByRole("button", { name: "Continue to access space", exact: true })
    .click();
  await p.getByRole("button", { name: /^Room/ }).click();
  assert.equal(
    await p
      .getByLabel("Available floor width (cm)", { exact: true })
      .inputValue(),
    "210",
  );
  await p.getByRole("button", { name: /^Equipment/ }).click();
  assert.equal(await width().inputValue(), "67");
  await catalogue();
  await product("Transport and Commode Chair");
  assert.equal(await width().inputValue(), "47");
  await width().fill("49");
  await catalogue();
  await product("Lynx Lite 20-inch");
  assert.equal(await width().inputValue(), "67");
  mark(
    "forward/back and related-screen client navigation retain active drafts; product drafts isolated",
  );
  await p.reload();
  await width().waitFor();
  assert.equal(await width().inputValue(), "66");
  assert.equal(await confirmed().isChecked(), false);
  mark("reload clears unsaved measurements and confirmation");
  await p.getByRole("link", { name: "RUANG home", exact: true }).click();
  await p.getByRole("link", { name: "Resume plan", exact: true }).click();
  await p.getByRole("heading", { name: "Space check", exact: true }).waitFor();
  await p.getByRole("button", { name: /^Equipment/ }).click();
  assert.equal(await width().inputValue(), "72");
  assert.equal(await confirmed().isChecked(), true);
  await p.getByRole("button", { name: /^Room/ }).click();
  assert.equal(
    await p
      .getByLabel("Available floor width (cm)", { exact: true })
      .inputValue(),
    "333",
  );
  mark(
    "explicit Resume Plan restores saved measurements and valid workflow state",
  );
  await p.getByRole("link", { name: "RUANG home", exact: true }).click();
  await p.getByRole("link", { name: "Start planning", exact: true }).click();
  await product("Lynx Lite 20-inch");
  assert.equal(await width().inputValue(), "66");
  assert.equal(await confirmed().isChecked(), false);
  await goto("/space-fit");
  await p
    .getByRole("heading", {
      name: "Choose equipment to check your space",
      exact: true,
    })
    .waitFor();
  assert.equal(await width().count(), 0);
  mark(
    "Start Planning resets active context without deleting My Plan; context-free check never selects saved equipment",
  );
  await goto("/doorway?equipment=wc-001");
  assert.equal(
    await p
      .getByLabel("Clear doorway width (cm)", { exact: true })
      .inputValue(),
    "",
  );
  await p.getByLabel("Clear doorway width (cm)", { exact: true }).fill("91");
  await catalogue();
  await product("Lynx Lite 20-inch", false);
  await p
    .getByRole("link", { name: "Check doorway", exact: true })
    .last()
    .click();
  assert.equal(
    await p
      .getByLabel("Clear doorway width (cm)", { exact: true })
      .inputValue(),
    "91",
  );
  await p.reload();
  assert.equal(
    await p
      .getByLabel("Clear doorway width (cm)", { exact: true })
      .inputValue(),
    "",
  );
  await goto("/doorway?equipment=wc-001&resume=true");
  assert.equal(
    await p
      .getByLabel("Clear doorway width (cm)", { exact: true })
      .inputValue(),
    "88",
  );
  mark(
    "doorway drafts retained internally, cleared by reload, saved values only restored on explicit edit",
  );
  await goto("/compare?equipment=wc-001&view=criteria");
  assert.equal(
    await p.getByLabel("Shared floor width (cm)", { exact: true }).inputValue(),
    "",
  );
  await p.getByLabel("Shared floor width (cm)", { exact: true }).fill("245");
  await catalogue();
  await product("Lynx Lite 20-inch", false);
  await p
    .getByRole("link", { name: "Compare options", exact: true })
    .last()
    .click();
  await p
    .getByRole("button", { name: "Edit shared criteria", exact: true })
    .click();
  assert.equal(
    await p.getByLabel("Shared floor width (cm)", { exact: true }).inputValue(),
    "245",
  );
  await p.reload();
  assert.equal(
    await p.getByLabel("Shared floor width (cm)", { exact: true }).inputValue(),
    "",
  );
  await goto("/compare?equipment=wc-001&view=criteria&resume=true");
  assert.equal(
    await p.getByLabel("Shared floor width (cm)", { exact: true }).inputValue(),
    "777",
  );
  mark(
    "comparison drafts clear on reload while explicitly saved criteria remain resumable",
  );
  await goto("/equipment");
  const discovery = p.locator(".ai-discovery-entry:visible");
  await discovery.locator(":scope > summary").click();
  await discovery
    .getByLabel("What are you preparing your home for?", { exact: false })
    .fill("Temporary planning prompt");
  const consent = discovery.locator(".privacy-consent input").first();
  await consent.check();
  await p.getByRole("link", { name: "My Plan", exact: true }).last().click();
  await catalogue();
  await discovery.locator(":scope > summary").click();
  assert.equal(
    await discovery
      .getByLabel("What are you preparing your home for?", { exact: false })
      .inputValue(),
    "Temporary planning prompt",
  );
  assert.equal(await consent.isChecked(), true);
  await p.getByRole("link", { name: "RUANG home", exact: true }).click();
  await p.getByRole("link", { name: "Start planning", exact: true }).click();
  await p.getByRole("heading", { name: "Equipment", exact: true }).waitFor();
  await discovery.locator(":scope > summary").click();
  assert.equal(
    await discovery
      .getByLabel("What are you preparing your home for?", { exact: false })
      .inputValue(),
    "",
  );
  assert.equal(await consent.isChecked(), false);
  await discovery
    .getByLabel("What are you preparing your home for?", { exact: false })
    .fill("Another unsaved prompt");
  await consent.check();
  await p.reload();
  await discovery.locator(":scope > summary").click();
  assert.equal(
    await discovery
      .getByLabel("What are you preparing your home for?", { exact: false })
      .inputValue(),
    "",
  );
  assert.equal(await consent.isChecked(), false);
  mark(
    "AI prompt/consent preserved during internal navigation, empty and unchecked after reload",
  );
  await p.close();
  const reopened = await context.newPage();
  await reopened.goto(base + "/my-plan");
  await reopened
    .getByRole("heading", { name: "Your home care plan", exact: true })
    .waitFor();
  assert.equal(
    await reopened.evaluate(
      () =>
        JSON.parse(localStorage.getItem("ruang:plan:v1")).measurements["wc-001"]
          .width,
    ),
    72,
  );
  await reopened
    .getByRole("button", { name: "Start over / reset saved plan", exact: true })
    .click();
  assert.equal(
    await reopened
      .getByLabel("Also delete saved custom equipment and its measurements", {
        exact: true,
      })
      .isChecked(),
    false,
  );
  reopened.once("dialog", (d) => d.dismiss());
  await reopened
    .getByRole("button", { name: "Confirm reset saved plan", exact: true })
    .click();
  assert.equal(
    await reopened.evaluate(
      () => JSON.parse(localStorage.getItem("ruang:plan:v1")).selected.length,
    ),
    1,
  );
  reopened.once("dialog", (d) => d.accept());
  await reopened
    .getByRole("button", { name: "Confirm reset saved plan", exact: true })
    .click();
  await reopened.waitForTimeout(200);
  const reset = await reopened.evaluate(() => ({
    plan: JSON.parse(localStorage.getItem("ruang:plan:v1")),
    ai: JSON.parse(localStorage.getItem("ruang:ai:v1")),
    other: localStorage.getItem("unrelated:test"),
  }));
  assert.deepEqual(reset.plan.selected, []);
  assert.equal(reset.plan.customEquipment[customId].notes, "Keep custom notes");
  assert.equal(reset.plan.measurements[customId].width, 61);
  assert.equal(reset.ai.observations["wc-001"].items[0], "Saved observation");
  assert.equal(reset.other, "keep");
  await reopened
    .getByRole("button", { name: "Start over / reset saved plan", exact: true })
    .click();
  await reopened
    .getByLabel("Also delete saved custom equipment and its measurements", {
      exact: true,
    })
    .check();
  await reopened
    .getByLabel("Also delete saved AI observations and summaries", {
      exact: true,
    })
    .check();
  reopened.once("dialog", (d) => d.accept());
  await reopened
    .getByRole("button", { name: "Confirm reset saved plan", exact: true })
    .click();
  await reopened.waitForTimeout(200);
  assert.equal(
    await reopened.evaluate(
      () =>
        Object.keys(
          JSON.parse(localStorage.getItem("ruang:plan:v1")).customEquipment,
        ).length,
    ),
    0,
  );
  assert.equal(
    await reopened.evaluate(() => localStorage.getItem("ruang:ai:v1")),
    null,
  );
  mark(
    "saved plan survives closing/reopening; reset requires confirmation; custom equipment and AI data deleted only when explicitly included",
  );
  for (const w of [320, 390, 768, 1280]) {
    await reopened.setViewportSize({ width: w, height: 844 });
    assert.equal(
      await reopened.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      ),
      false,
    );
  }
  await reopened.screenshot({
    path: dir + "/reset-plan-390.png",
    fullPage: true,
  });
  await reopened.goto(base + "/equipment/wc-001");
  await reopened.waitForFunction(
    () => document.querySelector("model-viewer")?.loaded,
    null,
    { timeout: 90000 },
  );
  assert.equal(
    await reopened.locator("model-viewer").getAttribute("ar-scale"),
    "fixed",
  );
  assert.match(
    await reopened.locator("model-viewer").getAttribute("ios-src"),
    /wc-001.usdz$/,
  );
  mark(
    "catalogue GLB loads with unchanged fixed-scale AR configuration after reset",
  );
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.posts, []);
  console.log("PASS " + JSON.stringify(report));
} finally {
  await browser.close();
  await writeFile(dir + "/results.json", JSON.stringify(report, null, 2));
}
