import { openSavedFixture } from "./saved-plan-fixture.mjs";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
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
  executablePath: "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const result = { errors: [], posts: [], widths: [] };
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(18000);
  p.on("pageerror", (e) => result.errors.push(e.message));
  await p.route("**/api/**", (r) => {
    result.posts.push(r.request().url());
    return r.abort();
  });
  if (dir) await mkdir(dir, { recursive: true });
  const progress = p.getByRole("navigation", {
    name: "Space check steps",
    exact: true,
  });
  async function states(expected) {
    await progress.waitFor();
    await p.waitForFunction(
      (expected) =>
        JSON.stringify(
          Array.from(
            document.querySelectorAll('nav[aria-label="Space check steps"] li'),
          ).map((x) => x.dataset.state),
        ) === JSON.stringify(expected),
      expected,
    );
    assert.deepEqual(
      await progress
        .locator("li")
        .evaluateAll((xs) => xs.map((x) => x.dataset.state)),
      expected,
    );
    assert.equal(await progress.locator("[aria-current=step]").count(), 1);
  }
  await openSavedFixture(p, base);
  await p.evaluate(
    (plan) => localStorage.setItem("ruang:plan:v1", JSON.stringify(plan)),
    plan,
  );
  await openSavedFixture(p, base + "/space-fit?equipment=" + a);
  await states(["current", "upcoming", "upcoming", "upcoming"]);
  assert.equal(
    await p.getByLabel("Equipment width (cm)", { exact: true }).inputValue(),
    "100",
  );
  assert.equal(await progress.locator("svg").count(), 0);
  assert.equal(
    await progress
      .locator("[aria-current=step] .progress-step-dot")
      .textContent(),
    "1",
  );
  for (const width of [320, 375, 390, 430, 768, 1280]) {
    await p.setViewportSize({ width, height: 844 });
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      ),
      false,
    );
    const boxes = await progress.locator("button").evaluateAll((xs) =>
      xs.map((x) => {
        const r = x.getBoundingClientRect();
        return { width: r.width, height: r.height };
      }),
    );
    for (const box of boxes) {
      assert.ok(box.width >= 44);
      assert.ok(box.height >= 44);
    }
    if ([320, 390, 1280].includes(width) && dir)
      await p.screenshot({
        path: dir + `/progress-equipment-${width}.png`,
        fullPage: true,
      });
    result.widths.push(width);
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p
    .getByRole("button", { name: "Continue to room size", exact: true })
    .click();
  await states(["complete", "current", "upcoming", "upcoming"]);
  await p.reload();
  await states(["complete", "current", "upcoming", "upcoming"]);
  await openSavedFixture(p, base + "/my-plan");
  await p
    .getByRole("link", { name: /QA family bed A/ })
    .first()
    .click();
  const resume = p
    .getByRole("link", { name: "Resume space check", exact: true })
    .first();
  await resume.waitFor();
  await p.waitForFunction(() =>
    document.querySelector('a[href*="step=results"]'),
  );
  await resume.click();
  await states(["complete", "complete", "complete", "current"]);
  // Normal Check always starts at Equipment, regardless of the stored checkpoint.
  await p
    .getByRole("navigation", { name: "Optional planning journey" })
    .getByRole("link", { name: "Check", exact: true })
    .click();
  await states(["current", "upcoming", "upcoming", "upcoming"]);
  await p
    .getByRole("button", { name: "Continue to room size", exact: true })
    .click();
  await p
    .getByRole("button", { name: "Continue to access space", exact: true })
    .click();
  await states(["complete", "complete", "current", "upcoming"]);
  await p
    .getByRole("button", { name: "Check fit & save", exact: true })
    .click();
  await states(["complete", "complete", "complete", "current"]);
  assert.equal(
    await progress
      .locator("[aria-current=step] .progress-step-dot")
      .textContent(),
    "4",
  );
  await p.getByRole("button", { name: "Back", exact: true }).click();
  await states(["complete", "complete", "current", "upcoming"]);
  await p.goBack();
  await states(["complete", "complete", "complete", "current"]);
  await p.getByRole("button", { name: "Rotate 90°", exact: true }).click();
  await p
    .getByText("Preview changed. Save explicitly to update My Plan.", {
      exact: true,
    })
    .waitFor();
  assert.equal(
    await p.evaluate(
      (id) =>
        JSON.parse(localStorage.getItem("ruang:plan:v1")).measurements[id]
          .orientation,
      a,
    ),
    "auto",
  );
  await p
    .getByRole("button", { name: "Edit measurements", exact: true })
    .click();
  await states(["current", "upcoming", "upcoming", "upcoming"]);
  await p.getByLabel("Equipment width (cm)", { exact: true }).fill("110");
  await p
    .getByText(/Measurements changed. Results need recalculation/)
    .waitFor();
  await p
    .getByRole("button", { name: "Continue to room size", exact: true })
    .click();
  await states(["current", "upcoming", "upcoming", "upcoming"]);
  await p
    .getByRole("button", { name: "Change equipment", exact: true })
    .click();
  await p
    .getByRole("combobox", { name: "Selected equipment", exact: true })
    .selectOption(b);
  await p
    .getByRole("heading", { name: "Equipment size", exact: true })
    .waitFor();
  await states(["current", "upcoming", "upcoming", "upcoming"]);
  assert.equal(
    await p.getByLabel("Equipment width (cm)", { exact: true }).inputValue(),
    "",
  );
  await p.reload();
  await states(["current", "upcoming", "upcoming", "upcoming"]);
  await openSavedFixture(p, base + "/space-fit?equipment=" + a);
  assert.equal(
    await p.getByLabel("Equipment width (cm)", { exact: true }).inputValue(),
    "100",
  );
  await states(["current", "upcoming", "upcoming", "upcoming"]);
  const after = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("ruang:plan:v1")),
  );
  assert.equal(after.measurements[a].width, 100);
  assert.deepEqual(after.measurements[b], plan.measurements[b]);
  assert.equal(after.measurements[a].roomWidth, 999);
  for (const path of [
    "/equipment",
    "/equipment/care-bed",
    "/preview",
    "/doorway",
    "/compare",
    "/my-plan",
    "/space-fit?equipment=" + a + "&step=results&view=summary",
    "/space-fit?equipment=" + a + "&step=results&view=insights",
    "/space-fit?equipment=" + a + "&step=results&view=layouts",
  ]) {
    await openSavedFixture(p, base + path);
    await p.locator("main h1").waitFor();
    assert.equal(await progress.count(), 0, `no internal stepper at ${path}`);
  }
  await openSavedFixture(p, base + "/my-plan");
  await p
    .getByRole("progressbar", { name: "Planning progress", exact: true })
    .waitFor();
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem("ruang:plan:v1")).checklist.length,
    ),
    plan.checklist.length,
  );
  // Home resumes explicitly saved facts; obsolete local drafts never override them.
  await p.evaluate(
    ({ id, m }) => {
      const plan = JSON.parse(localStorage.getItem("ruang:plan:v1"));
      plan.selected = [id];
      localStorage.setItem("ruang:plan:v1", JSON.stringify(plan));
      localStorage.setItem(
        `ruang:fit-draft:v1:${id}`,
        JSON.stringify({ ...m, orientation: "auto" }),
      );
      localStorage.setItem(`ruang:space-checkpoint:v1:${id}`, "room");
    },
    { id: a, m: plan.measurements[a] },
  );
  await openSavedFixture(p, base);
  await p.waitForFunction(() =>
    document
      .querySelector(".hero-resume")
      ?.getAttribute("href")
      ?.includes("step=results"),
  );
  await p.getByRole("link", { name: "Resume plan", exact: true }).click();
  await states(["complete", "complete", "complete", "current"]);
  await p.evaluate((id) => {
    const raw = { confirmed: false, width: 999 };
    raw.confirmed = false;
    localStorage.setItem(`ruang:fit-draft:v1:${id}`, JSON.stringify(raw));
    localStorage.setItem(`ruang:space-checkpoint:v1:${id}`, "results");
  }, a);
  await openSavedFixture(p, base);
  await p.waitForFunction(() =>
    document
      .querySelector(".hero-resume")
      ?.getAttribute("href")
      ?.includes("step=results"),
  );
  await p.getByRole("link", { name: "Resume plan", exact: true }).click();
  await states(["complete", "complete", "complete", "current"]);
  // Empty, new equipment must not inherit either saved item's completion.
  await openSavedFixture(p, base + "/space-fit?equipment=commode");
  await states(["current", "upcoming", "upcoming", "upcoming"]);
  assert.equal(
    await p.getByLabel("Equipment width (cm)", { exact: true }).inputValue(),
    "",
  );
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.posts, []);
  console.log(
    "PASS progress, saved/new equipment, resume, mobile states, back/refresh, stale previews, separate data and unrelated views " +
      JSON.stringify(result),
  );
} finally {
  await browser.close();
  if (dir)
    await writeFile(
      dir + "/progress-results.json",
      JSON.stringify(result, null, 2),
    );
}
