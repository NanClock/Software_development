import { test } from "node:test";
import assert from "node:assert/strict";
import {
  sessionId,
  sessionMessages,
  chatSessions,
  contextMessages,
} from "../src/core/chat-history.js";
test("legacy chats remain readable while new session has independent sorted context", () => {
  const rows = [
    { text: "旧问题", role: "user", timestamp: 1 },
    { text: "新回答", role: "assistant", timestamp: 4, sessionId: "new" },
    { text: "新问题", role: "user", timestamp: 3, sessionId: "new" },
  ];
  assert.equal(sessionId({}), "legacy");
  assert.deepEqual(
    sessionMessages(rows, "new").map((r) => r.text),
    ["新问题", "新回答"],
  );
  assert.equal(chatSessions(rows).length, 2);
  assert.equal(sessionMessages(rows, "empty").length, 0);
});
test('model history stays within six messages and 6000 characters',()=>{const rows=Array.from({length:20},(_,i)=>({role:i%2?'assistant':'user',text:String(i)+':'+ 'a'.repeat(2000)}));const context=contextMessages(rows);assert.ok(context.length<=6);assert.equal(context.reduce((sum,m)=>sum+m.content.length,0),6000);assert.ok(context.at(-1).content.startsWith('19:'));assert.deepEqual(contextMessages([]),[]);});
