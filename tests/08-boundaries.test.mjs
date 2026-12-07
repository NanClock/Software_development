import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { cleanRecords } from "../src/core/data.js";
import { generation } from "../src/state/store.js";
test("stage 8: core is platform independent; 30k unordered records clean safely", async () => {
  for (const f of await readdir("src/core")) {
    const code = await readFile("src/core/" + f, "utf8");
    assert.doesNotMatch(
      code,
      /\b(window|document|localStorage|indexedDB|navigator|fetch)\b/,
    );
  }
  const rows = Array.from({ length: 30000 }, (_, i) => ({
    type: "heartRate",
    value: 60 + (i % 30),
    timestamp: 30000 - i,
  }));
  const result = cleanRecords(rows, "p");
  assert.equal(result.valid.length, 30000);
  assert.equal(result.errors.length, 0);
  assert.equal(result.valid[0].timestamp, 1);
  const g = generation(),
    tokens = Array.from({ length: 1000 }, () => g.next());
  assert.equal(tokens.filter(g.valid).length, 1);
});
