import { test } from "node:test";
import assert from "node:assert/strict";
import { score, association } from "../src/core/scoring.js";
test("stage 4: missing mask, bounded scores, decay and confidence", () => {
  assert.equal(score([]).value, null);
  const now = Date.now(),
    r = [{ type: "sleep", value: 8, timestamp: now }];
  assert.equal(score(r).value, 100);
  assert.deepEqual(score(r).weights, [1, 0, 0, 0]);
  assert.ok(score(r, { delta: -100, timestamp: now }, now).value < 100);
  assert.equal(association("walk", [], []).effect, null);
  for (let i = 0; i < 100; i++) {
    const s = score([{ type: "steps", value: i * 100, timestamp: now }]);
    assert.ok(s.value >= 0 && s.value <= 100);
  }
});
