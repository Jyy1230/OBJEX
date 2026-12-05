/** Resize only oversized embedded image views. Geometry/accessors/animations retain exact bytes. */
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { validateBytes } from "gltf-validator";
const root = "public/models/catalogue/v3";
const audit = JSON.parse(await readFile(root + "/audit.json", "utf8"));
for (const report of audit) {
  const path = `${root}/${report.id}.glb`,
    input = await readFile(path),
    length = input.readUInt32LE(12),
    j = JSON.parse(input.subarray(20, 20 + length)),
    bin = input.subarray(28 + length);
  const images = new Map(j.images.map((image) => [image.bufferView, image]));
  const parts = [];
  let offset = 0,
    resized = 0;
  const textures = [];
  for (let i = 0; i < j.bufferViews.length; i++) {
    const view = j.bufferViews[i],
      source = bin.subarray(
        view.byteOffset ?? 0,
        (view.byteOffset ?? 0) + view.byteLength,
      );
    let bytes = source;
    if (images.has(i)) {
      const metadata = await sharp(source).metadata();
      if (Math.max(metadata.width, metadata.height) > 2048) {
        bytes = await sharp(source)
          .resize({
            width: 2048,
            height: 2048,
            fit: "inside",
            withoutEnlargement: true,
          })
          .jpeg({ quality: 95, chromaSubsampling: "4:4:4" })
          .toBuffer();
        images.get(i).mimeType = "image/jpeg";
        resized++;
      }
      const loaded = await sharp(bytes).metadata();
      textures.push({
        bufferView: i,
        source: [metadata.width, metadata.height],
        loaded: [loaded.width, loaded.height],
        bytes: bytes.length,
      });
    }
    const padding = Buffer.alloc(Math.ceil(bytes.length / 4) * 4);
    bytes.copy(padding);
    view.byteOffset = offset;
    view.byteLength = bytes.length;
    parts.push(padding);
    offset += padding.length;
  }
  if (resized) {
    j.buffers[0].byteLength = offset;
    const text = Buffer.from(JSON.stringify(j)),
      json = Buffer.alloc(Math.ceil(text.length / 4) * 4, 32);
    text.copy(json);
    const head = Buffer.alloc(20),
      chunk = Buffer.alloc(8);
    head.writeUInt32LE(0x46546c67, 0);
    head.writeUInt32LE(2, 4);
    head.writeUInt32LE(20 + json.length + 8 + offset, 8);
    head.writeUInt32LE(json.length, 12);
    head.writeUInt32LE(0x4e4f534a, 16);
    chunk.writeUInt32LE(offset, 0);
    chunk.writeUInt32LE(0x004e4942, 4);
    const output = Buffer.concat([head, json, chunk, ...parts]);
    const result = await validateBytes(new Uint8Array(output), {
      format: "glb",
      maxIssues: 200,
    });
    if (result.issues.numErrors) throw Error(report.id + " failed validation");
    // Explicitly compare all non-image buffer views (including animation tracks).
    const old = JSON.parse(input.subarray(20, 20 + length));
    for (let i = 0; i < old.bufferViews.length; i++)
      if (!images.has(i)) {
        const v = old.bufferViews[i];
        if (
          !bin
            .subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)
            .equals(parts[i].subarray(0, j.bufferViews[i].byteLength))
        )
          throw Error("Geometry/animation bytes changed");
      }
    await writeFile(path, output);
    report.preparedBytes = output.length;
    report.preparedSha256 = createHash("sha256").update(output).digest("hex");
    report.validationWarnings = result.issues.numWarnings;
  }
  report.mobileTextures = textures;
  report.resizedImages = resized;
  report.geometryAndAnimationViewsPreserved = true;
  console.log(
    report.id,
    input.length,
    "->",
    report.preparedBytes,
    "resized images",
    resized,
  );
}
await writeFile(root + "/audit.json", JSON.stringify(audit, null, 2) + "\n");
