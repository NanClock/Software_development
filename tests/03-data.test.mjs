import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanRecords, splitSleep, escapeHTML } from "../src/core/data.js";
import { sample, populations } from "../src/demo/samples.js";
import { csvRows } from "../src/platform/importer.js";
test("stage 3: six populations, missing items, invalid values, dedupe, midnight", () => {
  for (const [k] of populations) {
    const s = sample(k, "p");
    assert.equal(cleanRecords(s.rows, "p", "demo").valid.length, s.rows.length);
    assert.equal(s.activities[0].end > s.activities[0].start, true);
  }
  const result = cleanRecords(
    [
      { type: "heartRate", value: 999, timestamp: 1 },
      { type: "heartRate", value: 70, timestamp: 1 },
      { type: "heartRate", value: 70, timestamp: 1 },
      { type: "weight", value: "", timestamp: 1 },
    ],
    "p",
  );
  assert.equal(result.valid.length, 1);
  assert.equal(result.errors.length, 2);
  assert.equal(
    splitSleep(
      new Date(2026, 0, 1, 23).getTime(),
      new Date(2026, 0, 2, 7).getTime(),
    ).length,
    2,
  );
  assert.equal(escapeHTML("<script>"), "&lt;script&gt;");
  assert.equal(
    csvRows("type,value,timestamp\nheartRate,70,2026-12-07T01:00:00Z")[0].value,
    "70",
  );
});
