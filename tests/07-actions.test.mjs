import { test } from "node:test";
import assert from "node:assert/strict";
import { extractActions } from "../src/core/model-actions.js";
test("model action extraction fails closed on malformed and unsafe suggestions", () => {
  const p = { age: 15, height: 170, weight: 60, tags: [] };
  const safe = {
    title: "五分钟呼吸",
    reason: "放松",
    category: "减压",
    duration: 5,
  };
  assert.equal(
    extractActions(
      "```json\n" +
        JSON.stringify({
          actions: [
            safe,
            { ...safe, title: "节食减重" },
            { ...safe, calories: 50 },
          ],
        }) +
        "\n```",
      p,
    ).length,
    1,
  );
  assert.deepEqual(extractActions("{broken", p), []);
  assert.deepEqual(
    extractActions(JSON.stringify({ actions: [{ ...safe, duration: -1 }] }), p),
    [],
  );
});
