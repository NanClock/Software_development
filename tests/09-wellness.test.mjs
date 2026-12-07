import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bodyEstimate,
  stressReference,
  personalSuggestions,
} from "../src/core/wellness.js";
test("estimated pressure handles missing, low, high and age specific sleep", () => {
  assert.equal(stressReference([]).value, null);
  const now = Date.now(),
    rows = (hr, sleep, steps) => [
      { type: "heartRate", value: hr, timestamp: now },
      { type: "sleep", value: sleep, timestamp: now },
      { type: "steps", value: steps, timestamp: now },
    ];
  assert.equal(stressReference(rows(60, 8, 7000)).label, "Perfect Day");
  assert.ok(stressReference(rows(110, 3, 500)).value > 75);
  assert.notEqual(
    stressReference(rows(60, 7, 7000), 14).value,
    stressReference(rows(60, 7, 7000), 28).value,
  );
});
test("BMI fat estimates adults only and suggestions are relevant, never all listed", () => {
  const p = { height: 170, weight: 100, age: 28, sex: "male", tags: [] };
  assert.equal(bodyEstimate(p).category, "high");
  assert.equal(bodyEstimate({ ...p, age: 14 }).bodyFat, null);
  assert.equal(bodyEstimate({ ...p, weight: null }).bmi, null);
  const list = personalSuggestions(p, []);
  assert.ok(list.some((a) => a.title.includes("一餐")));
  assert.ok(list.length <= 3);
  assert.ok(!list.some((a) => a.category === "兴趣探索"));
});
