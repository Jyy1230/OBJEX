import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import {
  equipment,
  retiredEquipment,
  findEquipment,
  priceLabel,
  categories,
} from "../src/features/planning/catalogue";
import { assetForEquipment } from "../src/features/planning/assets";
import { catalogueCalibrations } from "../src/features/planning/calibration";
import { catalogueMeasurements } from "../src/features/planning/default-measurements";
import {
  emptyPlan,
  migratePlan,
  selectableEquipment,
} from "../src/features/spatial/store";
import { footprint } from "../src/features/spatial/footprint";
import { buildContext } from "../src/lib/ai/context";
import { inferCategories } from "../src/features/ai/discovery-intent";
import { planSchema } from "../src/features/ai/contracts";
const ids = [
  "bed-001",
  "bed-003",
  "bed-004",
  "wc-001",
  "lew-01",
  "lew-02",
  "wf-001",
  "wa-002",
  "cc-001",
  "cc-002",
  "mc-001",
  "pl-001",
];
const audit = JSON.parse(
  readFileSync("public/models/catalogue/v3/audit.json", "utf8"),
);
test("exactly twelve unique active products have matching GLB/USDZ and matching thumbnail/top-view assets", () => {
  assert.deepEqual(equipment.map((i) => i.id).sort(), ids.sort());
  assert.equal(new Set(equipment.map((i) => i.id)).size, 12);
  const top = JSON.parse(
    readFileSync("src/features/spatial/top-views.json", "utf8"),
  );
  for (const item of equipment) {
    const model = assetForEquipment(item.id)?.model;
    assert.ok(model);
    for (const url of [
      model.src,
      model.usdz,
      assetForEquipment(item.id)!.illustration,
      top[item.id]?.src,
    ]) {
      assert.ok(url);
      assert.ok(existsSync("public" + url));
    }
    assert.match(item.research!.source, /^https:\/\//);
  }
  assert.ok(!categories.includes("Patient Lifts / Hoists"));
  assert.ok(categories.includes("Comfort & Wellness"));
  assert.ok(categories.includes("Home & Living"));
});
test("all seven supplied originals are preserved and derivatives retain geometry/animation payloads, dimensions and grounding", () => {
  assert.equal(audit.length, 7);
  for (const a of audit) {
    const source = readFileSync(
        "public/models/catalogue/v3/originals/" + a.original,
      ),
      prepared = readFileSync(`public/models/catalogue/v3/${a.id}.glb`);
    assert.equal(
      createHash("sha256").update(source).digest("hex"),
      a.originalSha256,
    );
    assert.equal(a.validationErrors, 0);
    assert.ok(Math.abs(a.floorY) < 1e-6);
    assert.ok(a.materials.some((m: { colorMap: boolean }) => m.colorMap));
    const unpack = (b: Buffer) => {
      const n = b.readUInt32LE(12);
      return {
        j: JSON.parse(b.subarray(20, 20 + n).toString()),
        bin: b.subarray(28 + n),
      };
    };
    const old = unpack(source),
      next = unpack(prepared),
      images = new Set(
        old.j.images.map((i: { bufferView: number }) => i.bufferView),
      );
    for (let i = 0; i < old.j.bufferViews.length; i++)
      if (!images.has(i)) {
        const ov = old.j.bufferViews[i],
          nv = next.j.bufferViews[i];
        assert.ok(
          old.bin
            .subarray(ov.byteOffset ?? 0, (ov.byteOffset ?? 0) + ov.byteLength)
            .equals(
              next.bin.subarray(
                nv.byteOffset ?? 0,
                (nv.byteOffset ?? 0) + nv.byteLength,
              ),
            ),
        );
      }
    assert.deepEqual(next.j.animations, old.j.animations);
    assert.ok(
      a.mobileTextures.every(
        (t: { loaded: number[] }) => Math.max(...t.loaded) <= 2048,
      ),
    );
    assert.ok(a.dimensionsMetres.y > 0);
  }
  assert.equal(
    audit.find((a: { id: string }) => a.id === "wa-002").animations.length,
    1,
  );
  assert.equal(
    audit.find((a: { id: string }) => a.id === "mc-001").animations.length,
    0,
  );
});
test("retirement removes new choices and AI candidates without deleting historical records", () => {
  const p = migratePlan({
    version: 2,
    selected: ["bed-002", "wc-002", "h-001"],
    measurements: { "wc-002": { width: 60, depth: 90, source: "Owner" } },
    checklist: [],
  });
  assert.deepEqual(p.selected, ["bed-002", "wc-002", "h-001"]);
  assert.equal(p.measurements["wc-002"].source, "Owner");
  for (const id of ["bed-002", "wc-002", "h-001"]) {
    assert.ok(findEquipment(id));
    assert.ok(retiredEquipment.some((i) => i.id === id));
    assert.ok(!selectableEquipment(p).some((i) => i.id === id));
  }
  const context = buildContext("discover-equipment", {
    plan: p,
    text: "Equipment",
    consent: true,
    session: "catalogue-fixture",
  });
  assert.ok(!JSON.stringify(context).includes("Foxwheel"));
  assert.ok(!JSON.stringify(context).includes("ALFM009"));
});
test("sourced dimensions, model units and unknown footprints are never conflated", () => {
  assert.equal(catalogueMeasurements("bed-001").height, undefined);
  assert.equal(catalogueMeasurements("bed-003").height, undefined);
  assert.equal(catalogueMeasurements("wf-001").height, undefined);
  assert.equal(catalogueMeasurements("lew-01").width, 61.12);
  assert.equal(catalogueMeasurements("lew-02").depth, 95.2);
  assert.equal(catalogueMeasurements("cc-002").height, 89);
  for (const id of ["wa-002", "pl-001"]) {
    const m = catalogueMeasurements(id);
    assert.equal(m.width, undefined);
    assert.equal(m.depth, undefined);
    assert.equal(footprint({ ...m, roomWidth: 300, roomDepth: 300 }), null);
    assert.equal(catalogueCalibrations[id].fixedScale, false);
  }
  const saved = {
    width: 71,
    depth: 101,
    confirmed: true,
    source: "Owner tape",
  };
  assert.deepEqual(catalogueMeasurements("lew-01", saved), saved);
  assert.equal(findEquipment("pl-001")!.research!.listedDimensions!.width, 10);
  assert.ok(findEquipment("pl-001")!.research!.requiresMeasuredFootprint);
});
test("pricing preserves package quantities, alternatives and revised rental rate", () => {
  assert.match(priceLabel(findEquipment("lew-02")!), /RM200\/month rental/);
  assert.match(priceLabel(findEquipment("pl-001")!), /RM149\/set of 3/);
  assert.match(
    priceLabel(findEquipment("mc-001")!),
    /RM6,500 purchase.*RM99\/month rental.*5-year/,
  );
  assert.match(priceLabel(findEquipment("bed-003")!), /RM450\/3 months rental/);
  assert.equal(findEquipment("pl-001")!.research!.maxLoadKg, undefined);
  assert.equal(
    findEquipment("mc-001")!.research!.configurations![1].dimensions.depth,
    140,
  );
});
test("new categories are shared by custom records and AI schemas with conservative intent matching", () => {
  assert.deepEqual(inferCategories("massage lounger"), ["Comfort & Wellness"]);
  assert.deepEqual(inferCategories("snake plant"), ["Home & Living"]);
  const p = emptyPlan(),
    id = "user-11111111-1111-4111-8111-111111111111";
  p.customEquipment[id] = { id, name: "My plant", category: "Home & Living" };
  assert.equal(
    planSchema.parse(p).customEquipment[id].category,
    "Home & Living",
  );
});
