export const sessionId = (profile) => profile?.chatSessionId || "legacy";
export function contextMessages(records, maxCharacters = 6000) {
  let remaining = maxCharacters;
  const result = [];
  for (const m of [...records].reverse()) {
    if (result.length === 6 || remaining <= 0) break;
    if (!["user", "assistant"].includes(m.role) || typeof m.text !== "string")
      continue;
    const text = m.text.slice(-remaining);
    remaining -= text.length;
    result.unshift({ role: m.role, content: text });
  }
  return result;
}
export function sessionMessages(records, id) {
  return records
    .filter((m) => (m.sessionId || "legacy") === id)
    .sort((a, b) => a.timestamp - b.timestamp || (a.role === "user" ? -1 : 1));
}
export function chatSessions(records) {
  const ids = [...new Set(records.map((m) => m.sessionId || "legacy"))];
  return ids
    .map((id) => {
      const messages = sessionMessages(records, id);
      return {
        id,
        count: messages.length,
        timestamp: messages[0].timestamp,
        title:
          messages.find((m) => m.role === "user")?.text.slice(0, 50) ||
          "历史对话",
      };
    })
    .sort((a, b) => b.timestamp - a.timestamp);
}
