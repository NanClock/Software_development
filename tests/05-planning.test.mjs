import { test } from "node:test";
import assert from "node:assert/strict";
import { nutrition, guard, plans } from "../src/core/planning.js";
test("stage 5: nutrition floors and minor/elder safety", () => {
  for (const age of [14, 17, 28, 70, 90])
    for (const weight of [25, 60, 100]) {
      const p = { age, weight, height: 170, sex: "male", tags: ["loss"] };
      const n = nutrition(p);
      assert.ok(n.calories >= n.bmr);
      assert.ok(plans(p, { value: 30 }).every((a) => guard(a, p)));
      assert.equal(guard({ title: "断食" }, p), false);
      assert.equal(guard({ title: "餐单", calories: 100 }, p), false);
    }
  assert.equal(guard({ title: "减重" }, { age: 14, tags: [] }), false);
  assert.equal(guard({ title: "高冲击跳跃" }, { age: 70, tags: [] }), false);
});
