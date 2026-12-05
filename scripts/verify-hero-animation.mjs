/** Focused media/lifecycle checks. No GLB/AI/AR regression calls or external services. */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://127.0.0.1:3000",
  dir = process.env.RUANG_TEST_ARTIFACT_DIR ?? "/tmp/ruang-hero-smoke";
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
try {
  const c = await context();
  const p = await c.newPage();
  p.on("pageerror", (e) => report.errors.push(e.message));
  await p.goto(base + "/");
  await p.waitForFunction(() => {
    const v = document.querySelector(".hero-motion-video");
    return v && v.readyState >= 2 && !v.paused && v.currentTime > 0.1;
  });
  const media = await p
    .locator("video")
    .evaluate((v) => ({
      autoplay: v.autoplay,
      loop: v.loop,
      muted: v.muted,
      volume: v.volume,
      inline: v.playsInline,
      controls: v.controls,
      width: v.videoWidth,
      height: v.videoHeight,
      duration: v.duration,
    }));
  assert.deepEqual(
    [media.autoplay, media.loop, media.muted, media.inline],
    [true, true, true, true],
  );
  assert.equal(media.volume, 0);
  assert.equal(media.controls, false);
  assert.equal(media.width, 960);
  assert.equal(media.height, 540);
  assert.equal(media.duration, 9.5);
  assert.equal(
    await p.locator("video").evaluate((v) => getComputedStyle(v).objectFit),
    "cover",
  );
  const frame = await p.locator(".hero-motion-media").boundingBox();
  await p
    .getByRole("button", { name: "Pause hero animation", exact: true })
    .click();
  await p.waitForFunction(() => document.querySelector("video").paused);
  const afterPause = await p.locator(".hero-motion-media").boundingBox();
  assert.equal(afterPause.height, frame.height);
  const pausedAt = await p.locator("video").evaluate((v) => v.currentTime);
  await p.waitForTimeout(200);
  assert.ok(
    Math.abs(
      (await p.locator("video").evaluate((v) => v.currentTime)) - pausedAt,
    ) < 0.03,
  );
  await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await p.locator(".hero-motion-media").scrollIntoViewIfNeeded();
  assert.equal(await p.locator("video").evaluate((v) => v.paused), true);
  await p
    .getByRole("button", { name: "Play hero animation", exact: true })
    .click();
  await p.waitForFunction(() => !document.querySelector("video").paused);
  await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await p.waitForFunction(() => document.querySelector("video").paused);
  await p.locator(".hero-motion-media").scrollIntoViewIfNeeded();
  await p.waitForFunction(() => !document.querySelector("video").paused);
  await p.locator("video").evaluate((v) => (v.currentTime = v.duration - 0.15));
  await p.waitForFunction(
    () =>
      document.querySelector("video").currentTime < 1 &&
      !document.querySelector("video").paused,
  );
  assert.equal(
    await p.locator("video").evaluate((v) => getComputedStyle(v).opacity),
    "1",
  );
  report.checks.push(
    "Muted inline autoplay, loop wrap with poster never flashed, manual pause/play and persistent user pause, off-screen pause and visible resume.",
  );
  for (const size of ["Standard", "Large", "Extra large"]) {
    await p.getByRole("button", { name: /^Text size:/ }).click();
    await p.getByRole("radio", { name: size, exact: true }).check();
    await p.keyboard.press("Escape");
    for (const width of [320, 390, 1280]) {
      await p.setViewportSize({ width, height: 900 });
      const r = await p.locator(".hero-motion-media").boundingBox();
      assert.ok(Math.abs(r.width / r.height - 1.5) < 0.01);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      const target = await p.locator(".hero-media-toggle").boundingBox();
      assert.ok(target.width >= 44 && target.height >= 44);
    }
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.waitForFunction(() => !document.querySelector(".hero-motion-video"));
  assert.equal(await p.locator(".hero-media-toggle").count(), 0);
  assert.ok(
    await p
      .locator(".hero-motion-media img")
      .evaluate((e) => e.complete && e.naturalWidth > 0),
  );
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.locator(".hero-motion-media").scrollIntoViewIfNeeded();
  await p.waitForFunction(() => {
    const v = document.querySelector("video");
    return v && !v.paused && v.readyState >= 2;
  });
  await p.screenshot({ path: dir + "/mobile-extra-large.png", fullPage: true });
  report.checks.push(
    "Reserved 3:2 frame and 44px controls at 320/390/1280 across A/A+/A++; dynamic reduced-motion switches to poster and back.",
  );
  const reduced = await context({ reducedMotion: "reduce" });
  let videoRequests = 0;
  reduced.on("request", (r) => {
    if (r.url().includes("ruang-hero.mp4")) videoRequests++;
  });
  const rp = await reduced.newPage();
  await rp.goto(base + "/");
  await rp.locator(".hero-motion-media img").waitFor();
  await rp.waitForTimeout(300);
  assert.equal(await rp.locator("video").count(), 0);
  assert.equal(videoRequests, 0);
  await reduced.close();
  const failure = await context();
  await failure.route("**/videos/ruang-hero.mp4", (r) => r.abort());
  const fp = await failure.newPage();
  const failedRequest = failure.waitForEvent("requestfailed", (request) =>
    request.url().includes("ruang-hero.mp4"),
  );
  await fp.goto(base + "/");
  await failedRequest;
  await fp.waitForFunction(
    () =>
      document.querySelector(".hero-motion-media img")?.complete &&
      !document.querySelector("video") &&
      !document.querySelector(".hero-media-toggle"),
  );
  assert.equal(await fp.locator(".hero-media-toggle").count(), 0);
  assert.ok(
    await fp
      .locator(".hero-motion-media img")
      .evaluate((e) => e.naturalWidth > 0),
  );
  await failure.close();
  report.checks.push(
    "Initial reduced motion never downloads video; failed video request retains a decoded static poster.",
  );
  assert.deepEqual(report.errors, []);
  await writeFile(
    dir + "/report.json",
    JSON.stringify({ media, ...report }, null, 2),
  );
  for (const check of report.checks) console.log("PASS:", check);
} finally {
  await browser.close();
}
