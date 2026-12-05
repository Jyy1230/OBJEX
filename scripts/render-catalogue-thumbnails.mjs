/** Offline catalogue-only renders. Reads GLBs; never rewrites models, textures or USDZs. */
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import sharp from "sharp";
const require = createRequire(import.meta.url);
const { equipment } = require("../src/features/planning/catalogue.ts");
const { assetForEquipment } = require("../src/features/planning/assets.ts");
const { chromium } = await import(
  process.env.RUANG_PLAYWRIGHT_MODULE ?? "playwright"
);
const root = process.cwd();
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
  await mkdir("public/images/catalogue", { recursive: true });
  const p = await browser.newPage();
  await p.goto("http://127.0.0.1:" + server.address().port);
  const manifest = {};
  for (const item of equipment) {
    const model = assetForEquipment(item.id)?.model;
    if (!model) throw Error("Missing model for " + item.id);
    const digest = async (path) =>
      createHash("sha256")
        .update(await readFile("public" + path))
        .digest("hex");
    const hashes = {
      glb: await digest(model.src),
      usdz: model.usdz ? await digest(model.usdz) : undefined,
    };
    const layers = await p.evaluate(async (src) => {
      const T = await import("/three/build/three.module.js");
      const { GLTFLoader } =
        await import("/three/examples/jsm/loaders/GLTFLoader.js");
      const { RoomEnvironment } =
        await import("/three/examples/jsm/environments/RoomEnvironment.js");
      const gltf = await new GLTFLoader().loadAsync(src);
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
      renderer.setClearColor(0x000000, 0);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
      const scene = new T.Scene();
      scene.add(gltf.scene);
      const pmrem = new T.PMREMGenerator(renderer),
        env = new RoomEnvironment(),
        target = pmrem.fromScene(env);
      scene.environment = target.texture;
      scene.add(new T.HemisphereLight(0xffffff, 0x999999, 2));
      const span = Math.max(size.x, size.y, size.z);
      const sun = new T.DirectionalLight(0xffffff, 2);
      sun.position
        .copy(center)
        .add(new T.Vector3(-0.5, 5, 1).multiplyScalar(span));
      sun.target.position.copy(center);
      scene.add(sun.target);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = sun.shadow.camera.bottom = -span;
      sun.shadow.camera.right = sun.shadow.camera.top = span;
      sun.shadow.camera.near = span * 0.01;
      sun.shadow.camera.far = span * 6;
      sun.shadow.bias = -0.00015;
      sun.shadow.normalBias = span * 0.001;
      sun.shadow.radius = 4;
      scene.add(sun);
      gltf.scene.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      const ground = new T.Mesh(
        new T.PlaneGeometry(span * 4, span * 4),
        new T.ShadowMaterial({ color: 0x203b3d, opacity: 0.12 }),
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(center.x, box.min.y - span * 0.001, center.z);
      ground.receiveShadow = true;
      scene.add(ground);
      const camera = new T.OrthographicCamera(
        -span,
        span,
        span,
        -span,
        span * 0.001,
        span * 10,
      );
      camera.position
        .copy(center)
        .add(new T.Vector3(2, 1.3, 2.6).normalize().multiplyScalar(span * 3));
      camera.lookAt(center);
      camera.updateMatrixWorld();
      const projected = new T.Box3();
      for (const x of [box.min.x, box.max.x])
        for (const y of [box.min.y, box.max.y])
          for (const z of [box.min.z, box.max.z])
            projected.expandByPoint(
              new T.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse),
            );
      const frame =
        Math.max(
          projected.max.x - projected.min.x,
          projected.max.y - projected.min.y,
        ) / 0.82;
      camera.left = camera.bottom = -frame / 2;
      camera.right = camera.top = frame / 2;
      camera.updateProjectionMatrix();
      ground.visible = false;
      renderer.render(scene, camera);
      const product = renderer.domElement.toDataURL("image/png");
      ground.visible = true;
      gltf.scene.traverse((o) => {
        for (const m of [o.material].flat().filter(Boolean)) {
          m.colorWrite = false;
          m.depthWrite = false;
        }
      });
      renderer.render(scene, camera);
      const shadow = renderer.domElement.toDataURL("image/png");
      renderer.dispose();
      target.dispose();
      pmrem.dispose();
      env.dispose();
      ground.geometry.dispose();
      ground.material.dispose();
      sun.shadow.map?.dispose();
      gltf.scene.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [o.material].flat().filter(Boolean)) {
          for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
          m.dispose();
        }
      });
      return { product, shadow };
    }, model.src);
    const output = `public/images/catalogue/${item.id}.webp`;
    const product = Buffer.from(layers.product.split(",")[1], "base64");
    const shadow = await sharp(
      Buffer.from(layers.shadow.split(",")[1], "base64"),
    )
      .blur(6)
      .png()
      .toBuffer();
    const result = await sharp(shadow)
      .composite([{ input: product }])
      .webp({ quality: 88, alphaQuality: 100, effort: 6 })
      .toFile(output);
    if (
      hashes.glb !== (await digest(model.src)) ||
      (model.usdz && hashes.usdz !== (await digest(model.usdz)))
    )
      throw Error("Model changed: " + item.id);
    manifest[item.id] = {
      src: `/images/catalogue/${item.id}.webp`,
      category: item.category,
      model: model.src,
      modelSha256: hashes.glb,
      usdzSha256: hashes.usdz,
      bytes: result.size,
    };
    console.log(item.id, result.size, "bytes, transparent model render");
  }
  await writeFile(
    "src/features/planning/catalogue-thumbnails.json",
    JSON.stringify(manifest, null, 2) + "\n",
  );
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
}
