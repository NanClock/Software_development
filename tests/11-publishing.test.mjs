import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { build } from "../scripts/build.mjs";
test("publish bundle uses relative URLs and includes web assets only", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "gentle-publish-"));
  try {
    await build(directory);
    assert.deepEqual((await readdir(directory)).sort(), [
      "404.html",
      "index.html",
      "src",
    ]);
    const html = await readFile(path.join(directory, "index.html"), "utf8");
    assert.ok(html.includes('src="./src/main.js"'));
    assert.doesNotMatch(html, /(?:src|href)="\/src\//);
    const js = await readFile(path.join(directory, "src/main.js"), "utf8");
    assert.ok(js.includes("createStore"));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
