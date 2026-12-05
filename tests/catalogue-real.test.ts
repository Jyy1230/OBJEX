import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  equipment,
  findEquipment,
  priceLabel,
} from "../src/features/planning/catalogue";
import { catalogueMeasurements } from "../src/features/planning/default-measurements";
import {
  catalogueCalibrations,
  matchesConfiguredDimensions,
  quickLookLaunchUrl,
} from "../src/features/planning/calibration";
import {
  emptyPlan,
  migratePlan,
  allEquipment,
} from "../src/features/spatial/store";
import { restoreSpaceDraft } from "../src/features/spatial/workflow";
import { assessPlanning, compareSpatial } from "../src/features/spatial/engine";
import { buildContext } from "../src/lib/ai/context";
test("expanded catalogue retains source/date/pricing uncertainty and supplied-model mapping", () => {
  assert.equal(equipment.length, 11);
  assert.equal(new Set(equipment.map((x) => x.id)).size, 11);
  assert.match(priceLabel(findEquipment("bed-001")!), /RM150\/month rental/);
  assert.match(
    priceLabel(findEquipment("cc-001")!),
    /RM1,500 purchase.*promotional/,
  );
  for (const item of equipment) {
    assert.equal(item.research?.date, "2026-12-04");
    assert.match(item.research!.source, /^https:\/\//);
  }
  assert.equal(catalogueMeasurements("wf-001").height, undefined);
  assert.equal(catalogueMeasurements("bed-001").height, undefined);
  assert.equal(catalogueMeasurements("bed-002").height, undefined);
  assert.equal(catalogueMeasurements("wc-001").height, 94);
  assert.match(
    findEquipment("cc-001")!.research!.packaging!,
    /not confirmed equipment transport/,
  );
  assert.match(findEquipment("wc-001")!.research!.folded!, /axis meanings/);
});
test("supplier defaults never confirm measurements or overwrite saved values or legacy records", () => {
  const source = {
    width: 71,
    depth: 111,
    height: 99,
    confirmed: true,
    source: "My measured values",
    sourceDate: "2026-12-01",
  };
  assert.deepEqual(catalogueMeasurements("wc-001", source), source);
  assert.equal(
    catalogueMeasurements("wc-001", { width: 69, confirmed: false }).width,
    69,
  );
  assert.equal(catalogueMeasurements("wc-001").confirmed, false);
  assert.throws(
    () =>
      assessPlanning({
        ...catalogueMeasurements("wc-001"),
        roomWidth: 300,
        roomDepth: 300,
      }),
    /Confirm/,
  );
  assert.equal(restoreSpaceDraft("wf-001", {}).height, undefined);
  const old = emptyPlan();
  old.selected = ["wheelchair"];
  old.preferred = "wheelchair";
  old.measurements.wheelchair = source;
  old.checklist = ["old answer"];
  const migrated = migratePlan(old);
  assert.deepEqual(migrated.measurements.wheelchair, {
    ...source,
    mode: "basic",
  });
  assert.equal(migrated.preferred, "wheelchair");
  assert.equal(findEquipment("wheelchair")!.name, "Everyday wheelchair");
  assert.notEqual(findEquipment("wheelchair")!.id, "wc-001");
  assert.ok(allEquipment(migrated).some((x) => x.id === "wheelchair"));
});
test("fixed catalogue metadata matches audited geometry and rejects altered scale; imports stay unclassified", () => {
  const audit = JSON.parse(
    readFileSync("docs/model-audits/catalogue-v1.json", "utf8"),
  ) as {
    id: string;
    dimensionsMetres: number[];
    identityTransforms: boolean;
    boundsMetres: { min: number[] };
  }[];
  for (const item of audit) {
    const [x, y, z] = item.dimensionsMetres,
      c = catalogueCalibrations[item.id];
    assert.equal(matchesConfiguredDimensions({ x, y, z }, c), true);
    assert.equal(
      matchesConfiguredDimensions({ x: x * 2, y: y * 2, z: z * 2 }, c),
      false,
    );
    const raw = readFileSync(`public/models/catalogue/v1/${item.id}.glb`);
    const record = JSON.parse(
      readFileSync("docs/model-audits/catalogue-v1.json", "utf8"),
    ).find((x: { id: string }) => x.id === item.id);
    assert.equal(createHash("sha256").update(raw).digest("hex"), record.sha256);
    const usd = JSON.parse(
      readFileSync("docs/model-audits/catalogue-usdz-v1.json", "utf8"),
    ).find((x: { id: string }) => x.id === item.id);
    assert.equal(
      createHash("sha256")
        .update(readFileSync(`public/models/catalogue/v1/${item.id}.usdz`))
        .digest("hex"),
      usd.sha256,
    );
    assert.equal(usd.metresPerUnit, 1);
    assert.equal(c.fixedScale, true);
    assert.equal(c.deviceVerified, false);
    assert.ok(Math.abs(item.boundsMetres.min[1]) < 1e-7);
  }
  assert.equal(catalogueCalibrations["custom"], undefined);
  assert.equal(catalogueCalibrations["wf-001"].status, "provisional");
  assert.equal(
    quickLookLaunchUrl("blob:https://ruang.test/id", true),
    "blob:https://ruang.test/id#allowsContentScaling=0",
  );
  assert.equal(
    quickLookLaunchUrl("blob:https://ruang.test/id", false),
    "blob:https://ruang.test/id",
  );
});
test("real products compare against confirmed measurements and discovery excludes old generic catalogue entries", () => {
  const a = { ...catalogueMeasurements("wc-001"), confirmed: true },
    b = { ...catalogueMeasurements("wc-002"), confirmed: true };
  const result = compareSpatial(
    [
      { id: "wc-001", category: "Wheelchairs", measurements: a },
      { id: "wc-002", category: "Wheelchairs", measurements: b },
    ],
    { roomWidth: 60, roomDepth: 97, mode: "basic", orientation: "original" },
  );
  assert.equal(result.rows[0].space?.footprintFits, false);
  assert.equal(result.rows[1].space?.footprintFits, true);
  const context = buildContext("discover-equipment", {
    consent: true,
    session: "12345678-1234-4123-8123-123456789abc",
    text: "wheelchair",
  });
  assert.deepEqual(
    context.catalogue?.map((x) => x.id),
    ["wc-001", "wc-002", "lew-01", "lew-02"],
  );
  assert.equal(context.catalogue?.[0].research?.price.amount, 599);
});
