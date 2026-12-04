import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://localhost:3000",
  dir = process.env.RUANG_TEST_ARTIFACT_DIR;
const fixture = JSON.parse(
  await readFile(new URL("../tests/ai-fixtures.json", import.meta.url), "utf8"),
)["summarise-report"];
const plan = {
  version: 2,
  selected: ["care-bed", "wheelchair"],
  preferred: "care-bed",
  measurements: {
    "care-bed": {
      width: 90,
      depth: 200,
      height: 110,
      roomWidth: 180,
      roomDepth: 240,
      source: "Synthetic QA supplier sheet",
      sourceDate: "2026-12-03",
      confirmed: true,
      mode: "advanced",
      orientation: "original",
      allowancesConfirmed: true,
      allowances: {
        left: { value: 50, purpose: "Caregiver access" },
        right: { value: 50, purpose: "Patient transfer area" },
        front: { value: 20, purpose: "Walking space" },
        rear: { value: 20, purpose: "Equipment access" },
      },
    },
  },
  doorways: {
    "care-bed": {
      doorwayWidth: 80,
      transportWidth: 90,
      extra: 5,
      configuration: "assembled",
      confirmed: true,
    },
  },
  preparation: {
    "care-bed": { delivery: true, careTeam: true },
    wheelchair: { delivery: true, careTeam: true },
  },
  customEquipment: {},
  checklist: [],
  optional: {},
};
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const report = { errors: [], calls: [], widths: [], screens: [] };
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => report.errors.push(e.message));
  let fail = false;
  await p.route("**/api/ai/**", async (r) => {
    report.calls.push(r.request().url().split("/").pop());
    await new Promise((resolve) => setTimeout(resolve, 180));
    return fail
      ? r.fulfill({
          status: 503,
          json: {
            error: "Summary unavailable. Continue with the standard report.",
            code: "credits",
          },
        })
      : r.fulfill({
          json: { source: "live-ai", model: "test-fixture", data: fixture },
        });
  });
  if (dir) await mkdir(dir, { recursive: true });
  async function visit(path, title) {
    await p.goto(base + path);
    await p.getByRole("heading", { name: title, exact: true }).waitFor();
  }
  async function responsive(name) {
    for (const width of [320, 375, 390, 430, 768, 1280]) {
      await p.setViewportSize({ width, height: 844 });
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        false,
        name + " " + width,
      );
      assert.equal(
        await p
          .getByRole("navigation", { name: "Space check steps", exact: true })
          .count(),
        0,
      );
      if (!report.widths.includes(width)) report.widths.push(width);
    }
    await p.setViewportSize({ width: 390, height: 844 });
    if (dir)
      await p.screenshot({
        path: dir + "/" + name + "-390.png",
        fullPage: true,
      });
    report.screens.push(name);
  }
  await visit("/my-plan", "Your home care plan");
  assert.equal(
    await p
      .getByRole("link", { name: "Explore equipment", exact: true })
      .count(),
    1,
  );
  await responsive("empty-plan");
  await p.evaluate((plan) => {
    localStorage.setItem("ruang:plan:v1", JSON.stringify(plan));
    localStorage.setItem(
      "ruang:ai:v1",
      JSON.stringify({
        observations: {
          "care-bed": {
            items: ["Synthetic confirmed threshold observation."],
            confirmedAt: "2026-12-03T00:00:00Z",
          },
        },
      }),
    );
  }, plan);
  await visit("/my-plan", "Your home care plan");
  await p.getByText("12 of 16 steps handled", { exact: true }).waitFor();
  assert.equal(
    await p
      .getByRole("progressbar", { name: "Planning progress", exact: true })
      .getAttribute("aria-valuenow"),
    "12",
  );
  await responsive("dashboard");
  assert.equal(report.calls.length, 0);
  await p.getByRole("link", { name: "View all issues", exact: true }).click();
  await p
    .getByRole("heading", { name: "Needs attention", exact: true })
    .waitFor();
  await p.getByText("10 cm more width needed", { exact: true }).waitFor();
  await p.getByText("15 cm doorway shortfall", { exact: true }).waitFor();
  assert.equal(await p.locator(".preparation-issue-group").count(), 2);
  await responsive("issues");
  const issueLinks = await p
    .locator(".preparation-issue-row")
    .evaluateAll((xs) => xs.map((x) => x.getAttribute("href")));
  assert.ok(issueLinks.some((x) => x.includes("step=access")));
  assert.ok(issueLinks.some((x) => x.startsWith("/doorway")));
  await visit("/my-plan?view=equipment&equipment=care-bed", "Your equipment");
  await p.getByText("10 cm width shortfall", { exact: true }).waitFor();
  assert.equal(
    await p.getByRole("link", { name: "View 3D model", exact: true }).count(),
    0,
  );
  await p.getByRole("link", { name: /Import matching model/ }).waitFor();
  await responsive("equipment-detail");
  await p.getByRole("link", { name: /Preparation checklist/ }).click();
  await p
    .getByRole("heading", { name: "Preparation checklist", exact: true })
    .waitFor();
  assert.equal(await p.getByRole("checkbox").count(), 2);
  await p
    .getByText("Automatic from saved inputs", { exact: true })
    .first()
    .waitFor();
  await p
    .getByLabel("Delivery arrangements confirmed", { exact: false })
    .uncheck();
  assert.equal(
    await p.getByRole("progressbar").getAttribute("aria-valuenow"),
    "7",
  );
  await p.reload();
  assert.equal(
    await p
      .getByLabel("Delivery arrangements confirmed", { exact: false })
      .isChecked(),
    false,
  );
  await responsive("checklist");
  await p
    .getByLabel("Delivery arrangements confirmed", { exact: false })
    .check();
  await visit(
    "/my-plan?view=checklist&equipment=wheelchair",
    "Preparation checklist",
  );
  const optional = p
    .locator("li")
    .filter({ has: p.getByText("Doorway width checked", { exact: false }) });
  await optional
    .getByRole("button", { name: "Mark not applicable", exact: true })
    .click();
  assert.equal(
    await p.evaluate(
      () =>
        JSON.parse(localStorage.getItem("ruang:plan:v1")).optional.wheelchair
          .doorway,
    ),
    "na",
  );
  await optional
    .getByRole("button", { name: "Restore optional step", exact: true })
    .click();
  await visit(
    "/my-plan?equipment=care-bed#preparation-care-bed",
    "Preparation checklist",
  );
  await visit("/my-plan?view=ai", "Get a clearer next-step plan.");
  const ai = p.getByRole("region", {
    name: "AI preparation summary",
    exact: true,
  });
  assert.equal(await ai.getByRole("checkbox").isChecked(), false);
  assert.equal(
    await ai
      .getByRole("button", { name: "Generate AI Summary", exact: true })
      .isDisabled(),
    true,
  );
  await responsive("ai-entry");
  assert.equal(report.calls.length, 0);
  await ai.getByRole("checkbox").check();
  await ai
    .getByRole("button", { name: "Generate AI Summary", exact: true })
    .click();
  await ai
    .getByRole("heading", { name: "Your AI summary", exact: true })
    .waitFor();
  assert.equal(report.calls.length, 1);
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem("ruang:ai:v1")).summary,
    ),
    undefined,
  );
  await responsive("ai-result");
  await ai
    .getByRole("button", { name: "Save AI summary locally", exact: true })
    .click();
  await p
    .getByText("AI summary saved on this device", { exact: true })
    .waitFor();
  await p.reload();
  await ai
    .getByRole("heading", { name: "Your AI summary", exact: true })
    .waitFor();
  assert.equal(report.calls.length, 1);
  await visit("/report", "Home care preparation report");
  await p.getByText("12 of 16 steps handled", { exact: true }).waitFor();
  await responsive("report");
  const details = p.locator("article details");
  const closed = await details.evaluateAll((xs) => xs.map((x) => x.open));
  assert.ok(closed.some((x) => !x));
  if (dir) {
    await p.pdf({
      path: dir + "/preparation-report.pdf",
      format: "A4",
      printBackground: true,
    });
    assert.deepEqual(
      await details.evaluateAll((xs) => xs.map((x) => x.open)),
      closed,
    );
  }
  const download = p.waitForEvent("download");
  await p
    .getByRole("button", { name: "Download summary", exact: true })
    .click();
  const file = await download;
  assert.equal(file.suggestedFilename(), "ruang-care-plan.txt");
  const text = await readFile(await file.path(), "utf8");
  assert.match(text, /Synthetic QA supplier sheet/);
  assert.match(text, /left: 50 cm/);
  assert.match(text, /Synthetic confirmed threshold observation/);
  assert.match(text, /Review unresolved spatial requirements before ordering/);
  if (dir) await writeFile(dir + "/downloaded-summary.txt", text);
  await p.getByRole("button", { name: "Copy summary", exact: true }).click();
  await p.getByText(/Clipboard unavailable|Summary copied/).waitFor();
  const saved = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("ruang:plan:v1")),
  );
  assert.deepEqual(saved.measurements, plan.measurements);
  assert.deepEqual(saved.doorways, plan.doorways);
  await p.evaluate(() => {
    const plan = JSON.parse(localStorage.getItem("ruang:plan:v1"));
    plan.measurements["care-bed"].roomWidth = 170;
    localStorage.setItem("ruang:plan:v1", JSON.stringify(plan));
  });
  await visit("/my-plan?view=ai", "Your AI summary");
  await p
    .getByText(
      "OUTDATED — underlying plan changed; review or generate again.",
      { exact: true },
    )
    .waitFor();
  assert.equal(await ai.getByRole("checkbox").isChecked(), false);
  await ai.getByRole("checkbox").check();
  fail = true;
  await ai
    .getByRole("button", { name: "Generate AI Summary", exact: true })
    .click();
  await ai
    .getByText(/Summary unavailable. Continue with the standard report\./)
    .first()
    .waitFor();
  assert.equal(report.calls.length, 2);
  await ai
    .getByRole("link", { name: "View standard report", exact: true })
    .click();
  await p
    .getByRole("heading", { name: "Home care preparation report", exact: true })
    .waitFor();
  // Removing an entry preserves its saved measurements and clears only its preference/selection.
  await visit("/my-plan?view=equipment&equipment=care-bed", "Your equipment");
  await p.getByText("Equipment details & actions", { exact: true }).click();
  await p
    .getByRole("button", { name: "Remove from plan", exact: true })
    .click();
  await p
    .getByRole("heading", { name: "Your home care plan", exact: true })
    .waitFor();
  assert.equal(
    await p.evaluate(
      () =>
        JSON.parse(localStorage.getItem("ruang:plan:v1")).measurements[
          "care-bed"
        ].width,
    ),
    90,
  );
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem("ruang:plan:v1")).preferred,
    ),
    undefined,
  );
  await responsive("single-equipment");
  const longId = "user-cccccccc-cccc-cccc-cccc-cccccccccccc";
  await p.evaluate((id) => {
    const plan = JSON.parse(localStorage.getItem("ruang:plan:v1"));
    plan.customEquipment[id] = {
      id,
      name: "Family home care equipment with a long recorded descriptive name for mobile wrapping and readable planning details",
      category: "Hospital Beds",
      notes: "Synthetic QA notes preserved in the full report.",
    };
    plan.selected = [id];
    localStorage.setItem("ruang:plan:v1", JSON.stringify(plan));
  }, longId);
  await visit("/my-plan?view=equipment&equipment=" + longId, "Your equipment");
  await responsive("long-equipment-name");
  assert.deepEqual(report.errors, []);
  console.log("PASS preparation journey " + JSON.stringify(report));
} finally {
  await browser.close();
  if (dir)
    await writeFile(
      dir + "/preparation-results.json",
      JSON.stringify(report, null, 2),
    );
}
