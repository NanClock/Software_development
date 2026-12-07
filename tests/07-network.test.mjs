import { test } from "node:test";
import assert from "node:assert/strict";
import { contextFor, converse } from "../src/platform/llm.js";
test("stage 7: privacy omission, failed key, streaming boundaries and safe fallback", async () => {
  const p = { age: 14, bodyFat: 22, tags: [] };
  const c = contextFor(
    p,
    [{ type: "bodyFat", value: 22, timestamp: Date.now() }],
    [],
    [],
    { age: true },
  );
  assert.equal(c.bodyFat, undefined);
  assert.deepEqual(c.summary, []);
  const a = await converse({
    config: { url: "https://example.test", model: "x" },
    profile: p,
    context: c,
    text: "累",
    fetcher: async () => new Response("", { status: 401 }),
  });
  assert.match(a.reason, /密钥失效/);
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(
        encoder.encode(
          'data: {"choices":[{"delta":{"content":"你好"}}]}\n\ndata: [DONE]\n',
        ),
      );
      controller.close();
    },
  });
  const b = await converse({
    config: { url: "https://example.test", model: "x" },
    profile: p,
    context: c,
    text: "hi",
    fetcher: async () =>
      new Response(stream, {
        headers: { "Content-Type": "text/event-stream" },
      }),
  });
  assert.equal(b.text, "你好");
});
