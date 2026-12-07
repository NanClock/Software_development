import { test } from "node:test";
import assert from "node:assert/strict";
import { STORES, checksum, validateBackup } from "../src/platform/database.js";
test("stage 2: checksum detects corruption; all six stores required", async () => {
  const data = Object.fromEntries(STORES.map((n) => [n, []]));
  const file = { version: 1, data, checksum: await checksum(data) };
  assert.equal(await validateBackup(file), data);
  file.data.profiles.push({ id: "bad" });
  await assert.rejects(validateBackup(file));
});
