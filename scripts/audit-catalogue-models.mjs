import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { validateBytes } from "gltf-validator";
const report = [];
for (const id of ["wc-001", "wf-001", "cc-001"]) {
  const data = await readFile(
    new URL(`../public/models/catalogue/v1/${id}.glb`, import.meta.url),
  );
  const length = data.readUInt32LE(12),
    j = JSON.parse(data.subarray(20, 20 + length)),
    bin = data.subarray(28 + length);
  const validation = await validateBytes(new Uint8Array(data), {
    format: "glb",
    maxIssues: 100,
  });
  if (validation.issues.numErrors) throw new Error(id + ": invalid GLB");
  const bounds = {
    min: [Infinity, Infinity, Infinity],
    max: [-Infinity, -Infinity, -Infinity],
  };
  let vertices = 0;
  function traverse(index) {
    const node = j.nodes[index];
    if (node.matrix || node.translation || node.rotation || node.scale)
      throw new Error(
        id + ": audit must handle non-identity transforms explicitly",
      );
    if (node.mesh !== undefined)
      for (const p of j.meshes[node.mesh].primitives) {
        const a = j.accessors[p.attributes.POSITION],
          v = j.bufferViews[a.bufferView];
        if (a.componentType !== 5126 || a.type !== "VEC3" || a.sparse)
          throw new Error("Unsupported position accessor");
        for (let i = 0; i < a.count; i++)
          for (let axis = 0; axis < 3; axis++) {
            const n = bin.readFloatLE(
              (v.byteOffset ?? 0) +
                (a.byteOffset ?? 0) +
                i * (v.byteStride ?? 12) +
                axis * 4,
            );
            bounds.min[axis] = Math.min(bounds.min[axis], n);
            bounds.max[axis] = Math.max(bounds.max[axis], n);
          }
        vertices += a.count;
      }
    for (const child of node.children ?? []) traverse(child);
  }
  for (const node of j.scenes[j.scene ?? 0].nodes) traverse(node);
  report.push({
    id,
    sha256: createHash("sha256").update(data).digest("hex"),
    bytes: data.length,
    vertices,
    boundsMetres: bounds,
    dimensionsMetres: bounds.max.map((x, i) => x - bounds.min[i]),
    identityTransforms: true,
    units: j.nodes[0].extras?.sparc3dPhysicalUnits?.unit,
    materials: j.materials.map((m) => ({
      name: m.name,
      pbr: Boolean(m.pbrMetallicRoughness),
      extensions: m.extensions ?? {},
      baseColorTexture: m.pbrMetallicRoughness?.baseColorTexture?.index,
    })),
    textures: j.images.map((i) => ({
      mimeType: i.mimeType,
      embedded: i.bufferView !== undefined,
    })),
    validation: {
      errors: validation.issues.numErrors,
      warnings: validation.issues.numWarnings,
    },
    deviceVerified: false,
  });
}
await writeFile(
  new URL("../docs/model-audits/catalogue-v1.json", import.meta.url),
  JSON.stringify(report, null, 2) + "\n",
);
console.log(
  JSON.stringify(
    report.map(({ id, dimensionsMetres, boundsMetres, validation }) => ({
      id,
      dimensionsMetres,
      boundsMetres,
      validation,
    })),
  ),
);
