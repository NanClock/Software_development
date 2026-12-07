import { escapeHTML as e } from "../core/data.js";
import {
  sessionId,
  sessionMessages,
  chatSessions,
} from "../core/chat-history.js";
export function chatView(s) {
  const current = sessionId(s.profile),
    selected = s.historySession || current,
    archived = selected !== current,
    messages = sessionMessages(s.conversations, selected),
    sessions = chatSessions(s.conversations);
  return `<section class="card"><div class="top"><div><h2>此刻想说的，都可以慢慢说</h2><small>DeepSeek 联网问答 · 每个对话独立上下文，最多携带最近6条消息。</small></div><div class="toolbar"><button data-action="chat-clear">清空当前对话</button><button data-action="chat-history">历史记录（${sessions.filter((x) => x.id !== current).length}）</button></div></div><p class="muted">清空会将旧对话归档并开始新的上下文；历史查看不会发送给模型。</p>${s.showChatHistory ? `<section class="chat-history"><h3>聊天历史</h3>${sessions.map((x) => `<div class="history-row"><button data-action="chat-open" data-value="${e(x.id)}">${e(x.title)}${x.id === current ? " · 当前" : ""}<small> · ${new Date(x.timestamp).toLocaleString()} · ${x.count}条</small></button><button data-action="chat-delete" data-value="${e(x.id)}">删除</button></div>`).join("") || "<p>暂无历史记录</p>"}</section>` : ""}${archived ? '<div class="notice">正在查看历史对话（只读）<button data-action="chat-current">返回当前对话</button></div>' : ""}<div id="messages" aria-live="polite">${messages.map((m) => `<div class="message ${m.role === "user" ? "user" : ""}"><small>${m.role === "user" ? "我" : "缓缓"} · ${new Date(m.timestamp).toLocaleString()}</small><div>${e(m.text)}</div></div>`).join("") || '<p class="muted">新的对话，从这里开始。</p>'}${!archived && s.busy ? `<div class="message">${e(s.stream) || "正在倾听…"}</div>` : ""}</div>${!archived ? `<form id="chat-form"><label>消息<textarea id="chat-text" required maxlength="4000" placeholder="今天过得怎么样？"></textarea></label><button class="primary" ${s.busy ? "disabled" : ""}>发送</button>${s.busy ? '<button type="button" data-action="cancel-chat">取消等待</button>' : ""}</form>` : ""}</section>`;
}
