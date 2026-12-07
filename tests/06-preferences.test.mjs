import { test } from "node:test";
import assert from "node:assert/strict";
import {
  updatePreference,
  profileWithMeasurements,
} from "../src/core/preferences.js";
import { plans } from "../src/core/planning.js";
test("stage 6: action weights and latest measurements drive plans", () => {
  assert.ok(updatePreference({}, "自然", "完成", 5)["自然"] > 1);
  const p = profileWithMeasurements({ weight: 50 }, [
    { type: "weight", value: 60, timestamp: 2 },
    { type: "weight", value: 55, timestamp: 1 },
  ]);
  assert.equal(p.weight, 60);
  assert.equal(p.weightTime, 2);
  const teen = {
    age: 14,
    height: 165,
    weight: 50,
    sex: "male",
    tags: ["teen"],
  };
  assert.equal(
    plans(teen, { value: 60 }).filter((p) => p.category === "三餐饮食").length,
    1,
  );
});
