import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore, createBus, generation } from "../src/state/store.js";
test("stage 1: subscriptions, events and generation invalidate stale work", () => {
  const s = createStore({ n: 0 });
  let seen;
  s.subscribe((v) => (seen = v.n));
  s.set({ n: 2 });
  assert.equal(seen, 2);
  const bus = createBus();
  let x = 0;
  const off = bus.on("x", () => x++);
  bus.emit("x");
  off();
  bus.emit("x");
  assert.equal(x, 1);
  const g = generation(),
    a = g.next();
  g.next();
  assert.equal(g.valid(a), false);
});
