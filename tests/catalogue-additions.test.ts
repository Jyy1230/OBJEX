import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import {
  equipment,
  findEquipment,
  priceLabel,
} from "../src/features/planning/catalogue";
import { catalogueMeasurements } from "../src/features/planning/default-measurements";
import { assetForEquipment } from "../src/features/planning/assets";
import { catalogueCalibrations } from "../src/features/planning/calibration";
import {
  emptyPlan,
  migratePlan,
  allEquipment,
} from "../src/features/spatial/store";
import { assessPlanning, compareSpatial } from "../src/features/spatial/engine";
import { buildContext } from "../src/lib/ai/context";
import { inferCategories } from "../src/features/ai/discovery-intent";
const ids = ["bed-003", "bed-004", "h-001", "lew-01", "lew-02"];
test("five sourced additions retain all six existing IDs and label purchase/rental/unknown data", () => {
  assert.equal(equipment.length, 12);
  assert.equal(new Set(equipment.map((x) => x.id)).size, 12);
  for (const id of [
    "bed-001",
    "bed-002",
    "wc-001",
    "wc-002",
    "wf-001",
    "cc-001",
    ...ids,
  ])
    assert.ok(findEquipment(id)?.research);
  assert.match(priceLabel(findEquipment("bed-003")!), /RM200\/month rental/);
  assert.match(priceLabel(findEquipment("bed-004")!), /RM320\/month rental/);
  assert.match(priceLabel(findEquipment("h-001")!), /RM3,500 purchase/);
  for (const id of ids) {
    const r = findEquipment(id)!.research!;
    assert.match(r.date, /^2026-12-0[45]$/);
    assert.match(r.source, /^https:\/\//);
    assert.equal(catalogueMeasurements(id).confirmed, false);
  }
  for (const id of ["lew-01", "lew-02"]) {
    assert.ok(findEquipment(id)!.research!.dimensions.width! > 0);
    assert.ok(catalogueMeasurements(id).width! > 0);
    assert.ok(assetForEquipment(id)?.model?.src.endsWith(".glb"));
  }
  assert.equal(assetForEquipment("h-001")?.model, null);
  assert.equal(findEquipment("h-001")?.category, "Patient Lifts / Hoists");
});
test("platform and adjustable heights never become confirmed overall heights; saved dimensions stay intact", () => {
  assert.deepEqual(findEquipment("bed-003")!.research!.adjustableHeight, {
    min: 48,
    max: 72,
    label: "Listed adjustable height (platform datum requires confirmation)",
  });
  assert.equal(findEquipment("bed-004")!.research!.adjustableHeight?.min, 20);
  for (const id of ["bed-003", "bed-004", "h-001"]) {
    assert.equal(catalogueMeasurements(id).height, undefined);
    const saved = {
      width: 101,
      depth: 208,
      height: 111,
      confirmed: true,
      source: "My tape measure",
    };
    assert.deepEqual(catalogueMeasurements(id, saved), saved);
  }
  const plan = emptyPlan();
  plan.selected = ["wheelchair"];
  plan.measurements.wheelchair = { width: 72, depth: 110, confirmed: true };
  assert.equal(migratePlan(plan).measurements.wheelchair.width, 72);
  assert.equal(
    allEquipment(plan).some((x) => x.id === "h-001"),
    false,
  );
});
test("new bed and hoist measurements enter the unchanged planning/comparison calculations only after confirmation", () => {
  const bed = catalogueMeasurements("bed-003"),
    hoist = catalogueMeasurements("h-001");
  assert.throws(
    () => assessPlanning({ ...bed, roomWidth: 150, roomDepth: 250 }),
    /Confirm/,
  );
  assert.equal(
    assessPlanning({
      ...bed,
      confirmed: true,
      roomWidth: 150,
      roomDepth: 250,
      mode: "basic",
      orientation: "original",
    }).footprintFits,
    true,
  );
  assert.equal(
    assessPlanning({
      ...hoist,
      confirmed: true,
      roomWidth: 80,
      roomDepth: 150,
      mode: "basic",
      orientation: "original",
    }).footprintFits,
    true,
  );
  const comparison = compareSpatial(
    ["bed-003", "bed-004"].map((id) => ({
      id,
      category: "Hospital Beds",
      measurements: { ...catalogueMeasurements(id), confirmed: true },
    })),
    { roomWidth: 150, roomDepth: 250, mode: "basic", orientation: "original" },
  );
  assert.equal(comparison.rows.length, 2);
  assert.ok(comparison.rows.every((x) => x.space?.footprintFits));
});
test("hoist discovery and all five actual products use the existing AI context without provider calls", () => {
  assert.deepEqual(inferCategories("I need an electric patient lift hoist"), [
    "Patient Lifts / Hoists",
  ]);
  const context = buildContext("discover-equipment", {
    plan: emptyPlan(),
    text: "patient lift hoist",
    consent: true,
    session: "test-session",
  }) as { catalogue: { id: string }[] };
  assert.deepEqual(
    context.catalogue.map((x) => x.id),
    [],
  );
  const all = buildContext("discover-equipment", {
    plan: emptyPlan(),
    text: "equipment",
    consent: true,
    session: "test-session",
  }) as { catalogue: { id: string }[] };
  assert.ok(
    ids
      .filter((id) => id !== "h-001")
      .every((id) => all.catalogue.some((x) => x.id === id)),
  );
});
test("prepared bed mappings match audited floor-aligned metre assets and preserve originals/animations", () => {
  const audits = JSON.parse(
    readFileSync(
      new URL("../docs/model-audits/catalogue-v2.json", import.meta.url),
      "utf8",
    ),
  );
  const usdz = JSON.parse(
    readFileSync(
      new URL("../docs/model-audits/catalogue-usdz-v2.json", import.meta.url),
      "utf8",
    ),
  );
  const hash = (p: string) =>
    createHash("sha256")
      .update(readFileSync(new URL(p, import.meta.url)))
      .digest("hex");
  for (const audit of audits) {
    const id = audit.id,
      model = assetForEquipment(id)!.model!,
      c = catalogueCalibrations[id];
    assert.equal(model.src, `/models/catalogue/v2/${id}.glb`);
    assert.equal(model.usdz, `/models/catalogue/v2/${id}.usdz`);
    assert.equal(hash("../public" + model.src), audit.sha256);
    assert.equal(
      hash("../public/models/catalogue/v2/originals/" + audit.sourceFile),
      audit.sourceSHA256,
    );
    assert.equal(audit.rotationYDegrees, -90);
    assert.equal(audit.uniformScale, 1);
    assert.equal(audit.validation.errors, 0);
    assert.ok(audit.animations >= 2);
    assert.equal(audit.geometryAndMaterialBuffersUnchanged, true);
    assert.equal(c.deviceVerified, false);
    assert.equal(c.fixedScale, true);
    assert.equal(c.dimensions.x, 1);
    assert.equal(c.dimensions.z, 2.07);
    const ar = usdz.find((x: { id: string }) => x.id === id);
    assert.equal(hash("../public" + model.usdz), ar.sha256);
    assert.equal(ar.floorY, 0);
    assert.ok(
      ar.dimensionsMetres.every(
        (n: number, i: number) =>
          Math.abs(n - audit.dimensionsMetres[i]) < 1e-5,
      ),
    );
    assert.ok(ar.materialDefinitions >= 12);
  }
});
