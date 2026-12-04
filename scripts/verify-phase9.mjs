import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://localhost:3000";
const dir = process.env.RUANG_TEST_ARTIFACT_DIR;
const a = "user-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
  b = "user-bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const plan = {
  version: 2,
  selected: [a, b],
  measurements: {
    [a]: {
      width: 100,
      depth: 200,
      roomWidth: 999,
      roomDepth: 999,
      confirmed: true,
      mode: "basic",
      source: "Synthetic QA tape measure",
    },
    [b]: {
      width: 150,
      depth: 190,
      roomWidth: 80,
      roomDepth: 80,
      confirmed: true,
      mode: "basic",
      source: "Synthetic QA supplier sheet",
    },
  },
  checklist: [],
  customEquipment: {
    [a]: {
      id: a,
      name: "QA family bed A",
      category: "Hospital Beds",
      notes: "Synthetic test only.",
    },
    [b]: { id: b, name: "QA family bed B", category: "Hospital Beds" },
  },
  doorways: {
    [a]: {
      doorwayWidth: 100,
      transportWidth: 90,
      confirmed: true,
      configuration: "assembled",
    },
    [b]: {
      doorwayWidth: 100,
      transportWidth: 110,
      confirmed: true,
      configuration: "assembled",
    },
  },
  optional: {},
  preparation: {},
  scenario: {
    roomWidth: 140,
    roomDepth: 230,
    mode: "advanced",
    orientation: "original",
    allowancesConfirmed: true,
    allowances: {
      left: { value: 20, purpose: "Caregiver access" },
      right: { value: 20, purpose: "Caregiver access" },
      front: { value: 10, purpose: "Walking space" },
      rear: { value: 10, purpose: "Walking space" },
    },
  },
};
const browser = await chromium.launch({
  executablePath: process.env.RUANG_CHROMIUM_PATH ?? "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(18000);
  const errors = [],
    posts = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (r.method() === "POST") posts.push(r.url());
  });
  await p.route("**/api/ai/**", (r) => r.abort("blockedbyclient"));
  await p.goto(base);
  await p.evaluate(
    (plan) => localStorage.setItem("ruang:plan:v1", JSON.stringify(plan)),
    plan,
  );
  if (dir) await mkdir(dir, { recursive: true });
  for (const width of [320, 375, 390, 414, 430, 768, 1280]) {
    await p.setViewportSize({ width, height: 844 });
    await p.goto(base + "/compare?equipment=" + a);
    await p
      .getByRole("button", { name: "Compare options", exact: true })
      .click();
    await p
      .getByRole("heading", { name: "Compare your options", exact: true })
      .waitFor();
    const cards = p.getByTestId("compare-option-card");
    await cards
      .nth(0)
      .getByRole("button", { name: "View details", exact: true })
      .waitFor();
    await cards
      .nth(1)
      .getByRole("button", { name: "View details", exact: true })
      .waitFor();
    const first = await cards.nth(0).boundingBox(),
      second = await cards.nth(1).boundingBox();
    assert.ok(first && second);
    if (width < 768) {
      assert.ok(
        second.y >= first.y + first.height + 10,
        `products must stack at ${width}`,
      );
      assert.ok(first.width >= width - 50, `full-width card at ${width}`);
    } else {
      assert.ok(Math.abs(first.y - second.y) < 2);
      assert.ok(second.x >= first.x + first.width + 10);
    }
    assert.match(await cards.nth(0).innerText(), /Footprint fits/);
    assert.match(await cards.nth(1).innerText(), /50 cm width shortfall/);
    assert.match(await cards.nth(0).innerText(), /remaining/);
    assert.match(await cards.nth(1).innerText(), /shortfall/);
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      ),
      false,
    );
    if (width === 390 && dir)
      await p.screenshot({ path: dir + "/comparison-390.png", fullPage: true });
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p
    .getByRole("button", { name: "Choose preferred option", exact: true })
    .click();
  await p
    .getByRole("button", { name: "Choose QA family bed B", exact: true })
    .click();
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem("ruang:plan:v1")).preferred,
    ),
    b,
  );
  assert.equal(
    await p.evaluate(
      (id) =>
        JSON.parse(localStorage.getItem("ruang:plan:v1")).measurements[id]
          .roomWidth,
      a,
    ),
    999,
  );
  await p.goto(base + "/my-plan");
  await p.getByRole("heading", { name: "My Plan", exact: true }).waitFor();
  let card = p.locator("section.panel").filter({
    has: p.getByRole("heading", { name: "QA family bed A", exact: true }),
  });
  await card
    .locator("details")
    .getByText("Preparation checklist", { exact: false })
    .click();
  await card
    .getByLabel("Delivery arrangements confirmed", { exact: false })
    .check();
  await p.reload();
  await p.getByRole("heading", { name: "My Plan", exact: true }).waitFor();
  card = p.locator("section.panel").filter({
    has: p.getByRole("heading", { name: "QA family bed A", exact: true }),
  });
  await card
    .locator("details")
    .getByText("Preparation checklist", { exact: false })
    .click();
  assert.equal(
    await card
      .getByLabel("Delivery arrangements confirmed", { exact: false })
      .isChecked(),
    true,
  );
  await p.getByRole("link", { name: "View report", exact: true }).click();
  await p
    .getByRole("heading", { name: "Home Care Preparation Plan", exact: true })
    .waitFor();
  assert.match(
    await p.locator("article.preparation-report").innerText(),
    /Preferred option: QA family bed B/,
  );
  if (dir) {
    await p.pdf({
      path: dir + "/preparation-plan.pdf",
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
    });
  }
  const routes = [
    "/",
    "/equipment",
    "/equipment/care-bed",
    "/equipment/custom",
    "/space-fit?equipment=" + a,
    "/doorway?equipment=" + a,
    "/compare?equipment=" + a,
    "/my-plan",
    "/report",
    "/import",
    "/preview",
    "/tools/generation",
  ];
  for (const route of routes) {
    assert.equal((await p.goto(base + route)).status(), 200);
    await p.locator("h1").first().waitFor();
    for (const width of [320, 375, 390, 414, 430, 768, 1280]) {
      await p.setViewportSize({ width, height: 844 });
      for (const el of await p.locator("details.ai-panel").all())
        await el.evaluate((e) => (e.open = true));
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        false,
        `overflow ${route} ${width}`,
      );
      const small = await p
        .locator("input.field,select.field,textarea.field")
        .evaluateAll((els) =>
          els
            .filter(
              (e) =>
                getComputedStyle(e).display !== "none" &&
                e.getBoundingClientRect().height > 0,
            )
            .some((e) => parseFloat(getComputedStyle(e).fontSize) < 16),
        );
      assert.equal(small, false, `small form input ${route} ${width}`);
      if (width < 768) {
        const nav = p.getByRole("navigation", {
          name: "Main navigation",
          exact: true,
        });
        assert.equal(
          await nav.evaluate((e) => getComputedStyle(e).position),
          "fixed",
        );
        assert.ok((await nav.boundingBox()).height >= 58);
      }
    }
    if (
      dir &&
      ["/", "/equipment", "/my-plan", "/space-fit?equipment=" + a].includes(
        route,
      )
    ) {
      await p.setViewportSize({ width: 390, height: 844 });
      for (const el of await p.locator("details.ai-panel").all())
        await el.evaluate((e) => (e.open = false));
      await p.screenshot({
        path:
          dir +
          "/" +
          (route === "/" ? "home" : route.split("?")[0].replaceAll("/", "")) +
          "-390.png",
        fullPage: true,
      });
    }
  }
  await p.goto(base + "/equipment/care-bed");
  await p
    .getByRole("link", { name: "Import matching model", exact: true })
    .waitFor();
  assert.equal(
    await p
      .getByRole("button", { name: "View in your room", exact: true })
      .count(),
    0,
  );
  await p.getByRole("button", { name: "Add to My Plan", exact: true }).click();
  await p.getByRole("button", { name: "In My Plan", exact: true }).waitFor();
  await p.reload();
  await p.getByRole("button", { name: "In My Plan", exact: true }).waitFor();
  await p.goto(base + "/preview");
  await p
    .getByRole("button", { name: "Reset view", exact: true })
    .waitFor({ state: "visible" });
  await p.waitForFunction(() => document.querySelector("model-viewer")?.loaded);
  for (const name of ["Zoom in", "Zoom out", "Reset view"]) {
    const btn = p.getByRole("button", { name, exact: true });
    const box = await btn.boundingBox();
    assert.ok(box.width >= 44 && box.height >= 44);
    await btn.click();
  }
  await p.getByRole("button", { name: "Auto-rotate off", exact: true }).click();
  await p
    .getByRole("button", { name: "Auto-rotate on", exact: true })
    .waitFor();
  await p.getByRole("button", { name: "Reset view", exact: true }).click();
  assert.equal(
    await p
      .getByRole("button", { name: "View in your room", exact: true })
      .isDisabled(),
    true,
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(posts, []);
  console.log(
    "PASS Phase 9: full-width stacked mobile comparison / desktop columns, shared calculations, preference, collapsed checklist persistence, report/PDF, all routes at 320–1280, 16px inputs, fixed navigation, import fallback, saved equipment, real viewer controls, no browser errors or POST/AI calls.",
  );
} finally {
  await browser.close();
}
