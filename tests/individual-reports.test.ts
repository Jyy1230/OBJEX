import test from "node:test";
import assert from "node:assert/strict";
import { emptyPlan } from "../src/features/spatial/store";
import {
  equipmentReportPlan,
  removeSavedEquipment,
  reportFileStem,
} from "../src/features/spatial/report-scope";
import {
  recordFootprint,
  checkedFootprint,
  orientationPreview,
} from "../src/features/spatial/footprint";
import { reportData, summaryText } from "../src/features/spatial/report-data";
import { buildContext } from "../src/lib/ai/context";
import { publicPlan } from "../src/features/ai/contracts";
import {
  equipmentFingerprint,
  confirmedObservations,
  readAI,
  AI_KEY,
  savedAISummaryText,
  type AIState,
} from "../src/features/ai/local";
import { overflowRegions } from "../src/features/spatial/diagram-overflow";
const fixture = () => {
  const p = emptyPlan();
  p.selected = ["wc-001", "wf-001"];
  p.preferred = "wf-001";
  p.measurements["wc-001"] = recordFootprint({
    width: 66,
    depth: 100,
    roomWidth: 120,
    roomDepth: 80,
    source: "Selected wheelchair source",
  });
  p.measurements["wf-001"] = recordFootprint({
    width: 58,
    depth: 53,
    roomWidth: 60,
    roomDepth: 60,
    source: "Private walking-frame source",
  });
  p.scenario = {
    roomWidth: 999,
    roomDepth: 999,
    source: "Shared private comparison",
  };
  p.checklist = ["unrelated legacy note"];
  return p;
};
test("report and export isolate actual saved IDs, never all equipment or unrelated preferences/scenarios", () => {
  const p = fixture(),
    before = JSON.stringify(p),
    scoped = equipmentReportPlan(p, "wc-001")!;
  assert.deepEqual(scoped.selected, ["wc-001"]);
  assert.deepEqual(Object.keys(scoped.measurements), ["wc-001"]);
  assert.equal(scoped.preferred, undefined);
  assert.equal(scoped.scenario, undefined);
  assert.deepEqual(scoped.checklist, []);
  const data = reportData(p, "date", "wc-001");
  assert.deepEqual(
    data.entries.map((e) => e.id),
    ["wc-001"],
  );
  const text = summaryText(p, "date", "wc-001");
  assert.match(text, /Lynx Lite 20-inch/);
  assert.match(text, /Selected wheelchair source/);
  assert.doesNotMatch(
    text,
    /MM\/1407|Private walking|Shared private|unrelated legacy/,
  );
  assert.deepEqual(reportData(p, "date").entries, []);
  assert.equal(equipmentReportPlan(p, "bed-003"), null);
  assert.equal(equipmentReportPlan(p, undefined), null);
  assert.equal(JSON.stringify(p), before);
  assert.equal(
    reportFileStem("Lynx Lite 20-inch", "wc-001"),
    "RUANG_Lynx_Lite_20-inch_Report",
  );
  assert.doesNotMatch(reportFileStem("../A/B?", "wc-001"), /\.|\//);
});
test("server summary facts and observations include only selected equipment even if request has other saved records", () => {
  const p = fixture();
  const facts = buildContext("summarise-report", {
    consent: true,
    session: "test",
    equipmentId: "wc-001",
    plan: publicPlan(p),
    observations: [
      "wc-001: selected observation",
      "wf-001: private observation",
    ],
  });
  assert.deepEqual(
    facts.facts!.entries.map((e) => e.id),
    ["wc-001"],
  );
  assert.deepEqual(facts.observations, ["wc-001: selected observation"]);
  assert.doesNotMatch(
    JSON.stringify(facts),
    /Private walking|private observation|MM\/1407/,
  );
  assert.throws(
    () =>
      buildContext("summarise-report", {
        consent: true,
        session: "test",
        plan: publicPlan(p),
      }),
    /Choose one/,
  );
});
test("individual AI fingerprints ignore other items and stale summaries never leak into another export", () => {
  const p = fixture(),
    state: AIState = {
      observations: {
        "wc-001": { items: ["selected observation"], confirmedAt: "now" },
        "wf-001": { items: ["private observation"], confirmedAt: "now" },
      },
    };
  const fp = equipmentFingerprint(p, state, "wc-001");
  const other = structuredClone(p);
  other.measurements["wf-001"].width = 999;
  assert.equal(equipmentFingerprint(other, state, "wc-001"), fp);
  assert.deepEqual(
    confirmedObservations(equipmentReportPlan(p, "wc-001")!, state),
    ["wc-001: selected observation"],
  );
  state.summaries = {
    "wc-001": {
      data: {
        overview: "Selected item summary.",
        findings: [],
        issues: [],
        steps: ["Review the measurements."],
        supplierQuestions: [],
        careTeamQuestions: [],
        missing: [],
      },
      fingerprint: fp,
      model: "fixture",
      createdAt: "now",
    },
    "wf-001": {
      data: {
        overview: "Private other summary.",
        findings: [],
        issues: [],
        steps: [],
        supplierQuestions: [],
        careTeamQuestions: [],
        missing: [],
      },
      fingerprint: "other",
      model: "fixture",
      createdAt: "now",
    },
  };
  const raw = JSON.stringify(state);
  Object.defineProperty(globalThis, "localStorage", {
    value: { getItem: (key: string) => (key === AI_KEY ? raw : null) },
    configurable: true,
  });
  try {
    assert.equal(Object.keys(readAI().summaries!).length, 2);
    const text = summaryText(p, "date", "wc-001");
    assert.match(text, /Selected item summary/);
    assert.doesNotMatch(text, /Private other summary|private observation/);
    const changed = structuredClone(p);
    changed.measurements["wc-001"].roomWidth = 119;
    assert.doesNotMatch(
      savedAISummaryText(equipmentReportPlan(changed, "wc-001")!).join(" "),
      /Selected item summary/,
    );
  } finally {
    Reflect.deleteProperty(globalThis, "localStorage");
  }
});
test("removing one saved item preserves all other selections, records, observations and model catalogue data", () => {
  const p = fixture(),
    before = JSON.stringify(p),
    next = removeSavedEquipment(p, "wc-001");
  assert.deepEqual(next.selected, ["wf-001"]);
  assert.equal(next.preferred, "wf-001");
  assert.deepEqual(next.measurements, p.measurements);
  assert.equal(JSON.stringify(p), before);
  assert.equal(removeSavedEquipment(p, "wf-001").preferred, undefined);
});
test("orientation previews update dimensions and fit without mutating automatic saved checks or geometry", () => {
  const m = fixture().measurements["wc-001"],
    before = JSON.stringify(m),
    automatic = checkedFootprint(m)!;
  assert.equal(automatic.orientation, "rotated");
  assert.equal(automatic.footprintFits, true);
  const preview = orientationPreview({ ...m, orientation: "original" })!;
  assert.equal(preview.width, 66);
  assert.equal(preview.depth, 100);
  assert.equal(preview.footprintFits, false);
  assert.equal(preview.unusedDepth, -20);
  assert.equal(JSON.stringify(m), before);
  const facts = buildContext("spatial-advice", {
    consent: true,
    session: "test",
    equipmentId: "wc-001",
    plan: publicPlan(fixture()),
    measurements: { ...m, previewOrientation: "original" },
  });
  assert.equal(facts.facts!.entries[0].space!.orientation, "original");
  assert.equal(facts.facts!.entries[0].space!.footprintFits, false);
});
test("overflow highlights only disjoint outside regions and preserves shared room/equipment physical scale", () => {
  for (const [rw, rd, w, d] of [
    [120, 80, 66, 100],
    [50, 80, 66, 100],
    [100, 100, 50, 50],
    [100, 100, 100, 100],
  ]) {
    const regions = overflowRegions(rw, rd, w, d);
    for (const r of regions) {
      assert.ok(r.width > 0 && r.depth > 0);
      assert.ok(
        r.x + r.width <= 1e-8 ||
          r.x >= rw - 1e-8 ||
          r.y + r.depth <= 1e-8 ||
          r.y >= rd - 1e-8,
      );
    }
    const area = regions.reduce((sum, r) => sum + r.width * r.depth, 0);
    assert.equal(area, w * d - Math.min(rw, w) * Math.min(rd, d));
  }
  assert.deepEqual(overflowRegions(100, 100, 50, 50), []);
});
