/** Offline, reproducible GLB→USDZ/poster export. No Hi3D/Gateway calls. */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const base = process.env.RUANG_TEST_BASE_URL ?? "http://localhost:3000",
  out = process.env.RUANG_AR_OUTPUT_DIR ?? "/tmp/ruang-catalogue-ar";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.RUANG_CHROMIUM_PATH ?? "/usr/bin/chromium",
  headless: true,
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
try {
  const p = await browser.newPage({ viewport: { width: 600, height: 700 } });
  await p.route("**/api/**", (r) => r.abort());
  for (const id of (process.env.RUANG_AR_IDS ?? "wc-001,wf-001,cc-001").split(
    ",",
  )) {
    await p.goto(base + "/preview?equipment=" + id);
    await p.waitForFunction(
      () => document.querySelector("model-viewer")?.loaded,
      {},
      { timeout: 90000 },
    );
    const assets = await p.evaluate(async () => {
      const m = document.querySelector("model-viewer");
      m.autoRotate = false;
      m.setAttribute("ar-usdz-max-texture-size", "2048");
      await m.updateComplete;
      const toData = (blob) =>
        new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.readAsDataURL(blob);
        });
      const url = await m.prepareUSDZ();
      try {
        return {
          usdz: await toData(await (await fetch(url)).blob()),
          poster: await toData(
            await m.toBlob({ mimeType: "image/png", idealAspect: true }),
          ),
          dimensions: m.getDimensions(),
        };
      } finally {
        URL.revokeObjectURL(url);
      }
    });
    for (const [ext, data] of [
      ["usdz", assets.usdz],
      ["png", assets.poster],
    ])
      await writeFile(
        join(out, id + "." + ext),
        Buffer.from(data.split(",")[1], "base64"),
      );
    console.log(id, JSON.stringify(assets.dimensions));
  }
} finally {
  await browser.close();
}
console.log(
  "Offline exports written to " +
    out +
    ". Audit USDZ bounds/textures before versioning or deploying. This is not physical-device AR verification.",
);
