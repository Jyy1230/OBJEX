/** Correct bed axes without altering geometry, materials, animation tracks or originals. */
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Box3, Vector3 } from "three";
import { USDZExporter } from "three/examples/jsm/exporters/USDZExporter.js";
import { USDLoader } from "three/examples/jsm/loaders/USDLoader.js";
import { unzipSync, strFromU8 } from "fflate";
import { validateBytes } from "gltf-validator";
const root = new URL("../public/models/catalogue/v2/", import.meta.url),
  report = [],
  usdzReport = [];
for (const [id, file] of [
  ["bed-003", "remeds-manual-triple-crank-hospital-bed.glb"],
  ["bed-004", "remeds-ultra-low-electric-hospital-bed.glb"],
]) {
  const original = await readFile(new URL("originals/" + file, root));
  const len = original.readUInt32LE(12),
    j = JSON.parse(original.subarray(20, 20 + len));
  const load = async (data) =>
    new GLTFLoader().parseAsync(
      data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
      "",
    );
  const source = await load(original);
  source.scene.updateMatrixWorld(true);
  const sourceBox = new Box3().setFromObject(source.scene, true),
    sourceDims = sourceBox.getSize(new Vector3());
  const scene = j.scenes[j.scene ?? 0];
  const wrapper = j.nodes.length;
  j.nodes.push({
    name: "RUANG axis and floor alignment",
    rotation: [0, -Math.SQRT1_2, 0, Math.SQRT1_2],
    translation: [0, -sourceBox.min.y, 0],
    children: [...scene.nodes],
    extras: {
      units: "metres",
      note: "Rigid -90 degree Y rotation; no scaling or geometry distortion. Foot end now faces +Z.",
    },
  });
  scene.nodes = [wrapper];
  const json = Buffer.from(JSON.stringify(j));
  const padded = Buffer.alloc(Math.ceil(json.length / 4) * 4, 0x20);
  json.copy(padded);
  const tail = original.subarray(20 + len),
    header = Buffer.alloc(20);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(20 + padded.length + tail.length, 8);
  header.writeUInt32LE(padded.length, 12);
  header.writeUInt32LE(0x4e4f534a, 16);
  const result = Buffer.concat([header, padded, tail]);
  const validation = await validateBytes(new Uint8Array(result), {
    format: "glb",
    maxIssues: 100,
  });
  if (validation.issues.numErrors) throw new Error(id + " validation failed");
  const prepared = await load(result);
  prepared.scene.updateMatrixWorld(true);
  const box = new Box3().setFromObject(prepared.scene, true),
    dims = box.getSize(new Vector3());
  if (
    Math.abs(dims.x - 1) > 0.002 ||
    Math.abs(dims.z - 2.07) > 0.002 ||
    Math.abs(box.min.y) > 1e-6
  )
    throw new Error(id + " incorrect alignment");
  if (source.animations.length !== prepared.animations.length)
    throw new Error("Animation loss");
  await writeFile(new URL(id + ".glb", root), result);
  // Same Three USDZ exporter used by installed model-viewer, default static pose.
  const usdz = new Uint8Array(
    await new USDZExporter().parseAsync(prepared.scene, {
      maxTextureSize: 2048,
    }),
  );
  const entries = unzipSync(usdz),
    usda = strFromU8(entries["model.usda"]);
  if (!usda.includes("metersPerUnit = 1") || !usda.includes('upAxis = "Y"'))
    throw new Error("USDZ unit/axis mismatch");
  const geometry = Object.keys(entries).filter(
    (name) => name.startsWith("geometries/") && name.endsWith(".usda"),
  );
  if (!geometry.length || geometry.some((name) => !usda.includes(name)))
    throw new Error("Disconnected USDZ geometry");
  const decoded = new USDLoader().parse(usdz.buffer);
  decoded.updateMatrixWorld(true);
  const usdBox = new Box3().setFromObject(decoded, true),
    usdSize = usdBox.getSize(new Vector3());
  if (
    usdSize
      .toArray()
      .some(
        (value, axis) => Math.abs(value - dims.toArray()[axis]) > 0.00001,
      ) ||
    Math.abs(usdBox.min.y) > 0.00001
  )
    throw new Error("USDZ changed world bounds");
  await writeFile(new URL(id + ".usdz", root), usdz);
  usdzReport.push({
    id,
    sha256: createHash("sha256").update(usdz).digest("hex"),
    bytes: usdz.length,
    dimensionsMetres: usdSize.toArray(),
    floorY: usdBox.min.y,
    referencedGeometryFiles: geometry.length,
    materialDefinitions: (usda.match(/def Material /g) ?? []).length,
    metresPerUnit: 1,
    upAxis: "Y",
    staticDefaultPose: true,
    physicalDeviceVerified: false,
  });

  report.push({
    id,
    sourceFile: file,
    sourceSHA256: createHash("sha256").update(original).digest("hex"),
    sha256: createHash("sha256").update(result).digest("hex"),
    sourceBytes: original.length,
    bytes: result.length,
    sourceDimensionsMetres: sourceDims.toArray(),
    dimensionsMetres: dims.toArray(),
    boundsMetres: { min: box.min.toArray(), max: box.max.toArray() },
    units: "metres",
    rotationYDegrees: -90,
    uniformScale: 1,
    animations: prepared.animations.length,
    geometryAndMaterialBuffersUnchanged: true,
    validation: {
      errors: validation.issues.numErrors,
      warnings: validation.issues.numWarnings,
    },
    physicalDeviceVerified: false,
  });
}
await writeFile(
  new URL("../docs/model-audits/catalogue-v2.json", import.meta.url),
  JSON.stringify(report, null, 2) + "\n",
);
await writeFile(
  new URL("../docs/model-audits/catalogue-usdz-v2.json", import.meta.url),
  JSON.stringify(usdzReport, null, 2) + "\n",
);
console.log(
  JSON.stringify(
    report.map(({ id, dimensionsMetres, animations, validation }) => ({
      id,
      dimensionsMetres,
      animations,
      validation,
    })),
  ),
);
