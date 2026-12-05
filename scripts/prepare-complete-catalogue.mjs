/** Offline owner-supplied asset audit/export. No provider calls; originals and BIN geometry remain intact. */
import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { validateBytes } from "gltf-validator";
import sharp from "sharp";
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const root = process.cwd(),
  dir = "public/models/catalogue/v3";
const sources = {
  "bed-001": "bed-001.glb",
  "lew-01": "wellcare-powered-wheelchair_1.glb",
  "lew-02": "wellcare-wheelchair_2.glb",
  "wa-002": "aapharmacy-movease-quad-cane_1.glb",
  "cc-002": "bion-commode-chair_1.glb",
  "mc-001": "hi3d-cuckoo-bespoke-massage-lounger_2.glb",
  "pl-001": "pl-001.glb",
};
const reports = [];
for (const [id, file] of Object.entries(sources)) {
  const original = await readFile(`${dir}/originals/${file}`);
  let prepared = original;
  if (id === "mc-001") {
    const length = original.readUInt32LE(12),
      j = JSON.parse(original.subarray(20, 20 + length));
    const scene = j.scenes[j.scene ?? 0],
      index = j.nodes.length;
    j.nodes.push({
      name: "RUANG floor grounding (rigid translation only)",
      translation: [0, 0.5299891233444214, 0],
      children: [...scene.nodes],
    });
    scene.nodes = [index];
    const json = Buffer.from(JSON.stringify(j)),
      padded = Buffer.alloc(Math.ceil(json.length / 4) * 4, 32);
    json.copy(padded);
    const header = Buffer.from(original.subarray(0, 20));
    header.writeUInt32LE(
      20 + padded.length + original.length - (20 + length),
      8,
    );
    header.writeUInt32LE(padded.length, 12);
    prepared = Buffer.concat([header, padded, original.subarray(20 + length)]);
    if (
      !original
        .subarray(20 + length)
        .equals(prepared.subarray(20 + padded.length))
    )
      throw Error("BIN payload changed");
  }
  const validation = await validateBytes(new Uint8Array(prepared), {
    format: "glb",
    maxIssues: 200,
  });
  if (validation.issues.numErrors) throw Error(id + " invalid GLB");
  await writeFile(`${dir}/${id}.glb`, prepared);
  reports.push({
    id,
    original: file,
    originalBytes: original.length,
    preparedBytes: prepared.length,
    originalSha256: createHash("sha256").update(original).digest("hex"),
    preparedSha256: createHash("sha256").update(prepared).digest("hex"),
    validationErrors: validation.issues.numErrors,
    validationWarnings: validation.issues.numWarnings,
    adjustment:
      id === "mc-001"
        ? "Rigid Y +0.5299891233444214m grounding only; no scaling"
        : "None; supplied dimensions and transforms preserved",
  });
}
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://local");
    let path;
    if (url.pathname.startsWith("/three/"))
      path = resolve(root, "node_modules/three", url.pathname.slice(7));
    else if (url.pathname.startsWith("/models/"))
      path = resolve(root, "public", url.pathname.slice(1));
    else {
      res.setHeader("Content-Type", "text/html");
      return res.end(
        '<html><body><script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script></body></html>',
      );
    }
    if (!path.startsWith(root + "/")) throw Error();
    res.setHeader(
      "Content-Type",
      path.endsWith(".js") ? "application/javascript" : "model/gltf-binary",
    );
    res.end(await readFile(path));
  } catch {
    res.statusCode = 404;
    res.end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  headless: true,
  args: [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  await mkdir("public/images/products", { recursive: true });
  await mkdir("public/images/top-view", { recursive: true });
  const p = await browser.newPage();
  await p.goto("http://127.0.0.1:" + server.address().port);
  const topViews = JSON.parse(
    await readFile("src/features/spatial/top-views.json", "utf8"),
  );
  for (const report of reports) {
    const result = await p.evaluate(async (id) => {
      const T = await import("/three/build/three.module.js");
      const { GLTFLoader } =
        await import("/three/examples/jsm/loaders/GLTFLoader.js");
      const { USDZExporter } =
        await import("/three/examples/jsm/exporters/USDZExporter.js");
      const { RoomEnvironment } =
        await import("/three/examples/jsm/environments/RoomEnvironment.js");
      const gltf = await new GLTFLoader().loadAsync(
        `/models/catalogue/v3/${id}.glb`,
      );
      gltf.scene.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(gltf.scene, true),
        size = box.getSize(new T.Vector3()),
        center = box.getCenter(new T.Vector3());
      const renderer = new T.WebGLRenderer({
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
      });
      renderer.setSize(640, 640);
      renderer.setClearColor(0xf7f5ef, 0);
      const scene = new T.Scene();
      scene.add(gltf.scene);
      const pmrem = new T.PMREMGenerator(renderer);
      const env = new RoomEnvironment();
      const target = pmrem.fromScene(env);
      scene.environment = target.texture;
      scene.add(new T.HemisphereLight(0xffffff, 0x999999, 2));
      const sun = new T.DirectionalLight(0xffffff, 2);
      sun.position.set(-2, 8, 4);
      scene.add(sun);
      const span = Math.max(size.x, size.y, size.z) * 1.5;
      const camera = new T.OrthographicCamera(
        -span / 2,
        span / 2,
        span / 2,
        -span / 2,
        0.001,
        100,
      );
      camera.position
        .copy(center)
        .add(new T.Vector3(2, 1.3, 2.6).normalize().multiplyScalar(span * 3));
      camera.lookAt(center);
      renderer.render(scene, camera);
      const poster = renderer.domElement.toDataURL("image/png");
      const topSpan = Math.max(size.x, size.z) * 1.04;
      const top = new T.OrthographicCamera(
        -topSpan / 2,
        topSpan / 2,
        topSpan / 2,
        -topSpan / 2,
        0.001,
        100,
      );
      top.position.set(center.x, box.max.y + 10, center.z);
      top.up.set(0, 0, -1);
      top.lookAt(center);
      renderer.render(scene, top);
      const overhead = renderer.domElement.toDataURL("image/png");
      const usdz = await new USDZExporter().parseAsync(gltf.scene, {
        maxTextureSize: 2048,
      });
      const bytes = new Uint8Array(usdz);
      const blob = new Blob([bytes]);
      const data = await new Promise((r) => {
        const f = new FileReader();
        f.onload = () => r(f.result);
        f.readAsDataURL(blob);
      });
      const materials = [];
      gltf.scene.traverse((o) => {
        if (o.isMesh)
          for (const m of [o.material].flat())
            materials.push({
              name: m.name,
              colorMap: !!m.map,
              normalMap: !!m.normalMap,
            });
      });
      renderer.dispose();
      target.dispose();
      pmrem.dispose();
      env.dispose();
      gltf.scene.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [o.material].flat().filter(Boolean)) {
          for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
          m.dispose();
        }
      });
      return {
        poster,
        overhead,
        usdz: data,
        dimensions: { x: size.x, y: size.y, z: size.z },
        floorY: box.min.y,
        animations: gltf.animations.map((a) => a.name),
        materials,
      };
    }, report.id);
    const png = Buffer.from(result.poster.split(",")[1], "base64");
    await sharp(png)
      .trim({ threshold: 4 })
      .resize({
        width: 576,
        height: 576,
        fit: "contain",
        background: "#F7F5EF",
      })
      .extend({
        top: 32,
        bottom: 32,
        left: 32,
        right: 32,
        background: "#F7F5EF",
      })
      .webp({ quality: 88 })
      .toFile(`public/images/products/${report.id}.webp`);
    await sharp(Buffer.from(result.overhead.split(",")[1], "base64"))
      .trim({ threshold: 4 })
      .webp({ quality: 88 })
      .toFile(`public/images/top-view/${report.id}.webp`);
    await writeFile(
      `${dir}/${report.id}.usdz`,
      Buffer.from(result.usdz.split(",")[1], "base64"),
    );
    topViews[report.id] = {
      src: `/images/top-view/${report.id}.webp`,
      width: result.dimensions.x * 100,
      depth: result.dimensions.z * 100,
    };
    Object.assign(report, {
      dimensionsMetres: result.dimensions,
      floorY: result.floorY,
      animations: result.animations,
      materials: result.materials,
      usdzBytes: Buffer.from(result.usdz.split(",")[1], "base64").length,
    });
    console.log(report.id, JSON.stringify(result.dimensions), report.usdzBytes);
  }
  await writeFile(
    "src/features/spatial/top-views.json",
    JSON.stringify(topViews, null, 2) + "\n",
  );
  await writeFile(`${dir}/audit.json`, JSON.stringify(reports, null, 2) + "\n");
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
}
