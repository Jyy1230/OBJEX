import test from "node:test";
import assert from "node:assert/strict";
import { validateAIOutput } from "../src/features/ai/validation";
import {
  compactRoomResult,
  roomInsightParts,
} from "../src/features/ai/room-insights";
import { instructions } from "../src/lib/ai/context";
const room = {
  description:
    "Furniture appears near the intended equipment area. There is also decoration on the wall.",
  observations: [
    "Cabinet: A cabinet appears beside the intended area.",
    "Floor: Furniture appears near the intended area.",
    "Window: Curtains are visible.",
  ],
  concerns: [
    "Floor: Furniture appears near the intended area.",
    "Route: A route may be obstructed.",
  ],
  measure: [
    "Floor width: Measure the clear floor width.",
    "Floor length: Measure the clear floor length.",
    "Nearby furniture: Measure where furniture will remain.",
    "More: Measure another area.",
  ],
  preparation: [
    "Measure the intended equipment area.",
    "Review every piece of furniture.",
  ],
  limitations: ["A photo cannot establish measurements."],
};
test("room output preserves its contract while bounding and deduplicating relevant findings", () => {
  const result = validateAIOutput("analyse-room", room);
  assert.equal(
    result.description,
    "Furniture appears near the intended equipment area.",
  );
  assert.equal(result.concerns.length + result.observations.length, 3);
  assert.deepEqual(result.concerns, room.concerns);
  assert.deepEqual(result.observations, [room.observations[0]]);
  assert.equal(result.measure.length, 3);
  assert.deepEqual(result.preparation, [room.preparation[0]]);
  assert.deepEqual(compactRoomResult(result), result);
  assert.deepEqual(room.measure.length, 4); // no mutation of the provider envelope
});
test("room titles and brief descriptions support both existing responses and titled strings", () => {
  assert.deepEqual(
    roomInsightParts("Floor width: Measure between fixed furniture."),
    { title: "Floor width", description: "Measure between fixed furniture." },
  );
  assert.deepEqual(roomInsightParts("A cabinet appears beside the bed."), {
    title: "Furniture nearby",
    description: "A cabinet appears beside the bed.",
  });
  const result = compactRoomResult({
    ...room,
    observations: [],
    concerns: ["Possible obstruction: " + "furniture ".repeat(55)],
    measure: [],
    preparation: [],
  });
  assert.ok(
    roomInsightParts(result.concerns[0]).description.split(" ").length <= 24,
  );
});
test("room safety validation runs before shortening or dropping lower-priority prose", () => {
  assert.throws(
    () =>
      validateAIOutput("analyse-room", {
        ...room,
        measure: [...room.measure, "The room is 300 cm wide."],
      }),
    { code: "output" },
  );
  assert.throws(
    () =>
      validateAIOutput("analyse-room", {
        ...room,
        description: "A floor is visible. The room is safe.",
      }),
    { code: "output" },
  );
  const result = validateAIOutput("analyse-room", {
    ...room,
    concerns: ["The equipment fits within the room."],
  });
  assert.ok(!result.concerns.length);
});
test("room-only instructions ask for concise equipment-focused checks without inferred measurements", () => {
  assert.match(instructions["analyse-room"], /THREE items combined/);
  assert.match(instructions["analyse-room"], /ONE practical next-step/);
  assert.match(instructions["analyse-room"], /No numerical measurements/);
});

test("nearby furniture observations survive when generic concerns fill the response budget", () => {
  const result = validateAIOutput("analyse-room", {
    ...room,
    concerns: [
      "Route: A route may be obstructed.",
      "Photo: The far corner appears unclear.",
      "Floor: Review the intended area in person.",
    ],
    observations: [
      "Side table: A side table appears beside the intended bed position.",
      "Room divider: Check the space beside the visible room divider.",
    ],
  });
  assert.equal(result.concerns.length + result.observations.length, 3);
  assert.equal(result.observations.length, 2);
  assert.match(result.observations[0], /side table/);
  assert.match(result.observations[1], /room divider/);
  assert.deepEqual(compactRoomResult(result), result);
});
