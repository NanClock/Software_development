import { guard } from "../core/planning.js";
import { extractActions } from "../core/model-actions.js";
export function contextFor(p, records, selected, history, privacy) {
  const context = {};
  for (const key of ["age", "sex", "height", "weight", "bodyFat", "tags"])
    if (privacy[key]) context[key] = p[key];
  context.summary = records
    .filter((r) => privacy[r.type] && r.timestamp >= Date.now() - 86400000)
    .map(({ type, value, timestamp, source }) => ({
      type,
      value,
      timestamp,
      source,
    }));
  if (privacy.plans) context.plans = selected;
  if (privacy.history)
    context.history = history
      .slice(-6)
      .map(({ role, text }) => ({ role, content: text }));
  return context;
}
export function localReply(text) {
  return `听起来你想为自己做一点调整。${/餐|吃/.test(text) ? "可以先从一份熟悉的家常饭菜开始，按饥饱感调整。" : /累|烦/.test(text) ? "今天有些累的话，可以先停下来呼吸五分钟，也可以只聊聊。" : "可以从五分钟散步、听一段器乐或随手写几句话中，选一个愿意尝试的。"}你可以选择采纳、修改，或者暂时不行动。`;
}
export async function converse({
  config,
  context,
  text,
  profile,
  onChunk = () => {},
  signal,
  fetcher = fetch,
}) {
  const fallback = (reason) => ({
    text: localReply(text),
    reason,
    actions: [],
  });
  if (!config?.url || !config?.model)
    return fallback("未配置模型，使用本地陪伴");
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal?.addEventListener("abort", cancel, { once: true });
  const timeout = setTimeout(
    cancel,
    Math.min(30000, Math.max(1000, Number(config.timeout) || 6000)),
  );
  try {
    const url = new URL(config.url);
    if (!["https:", "http:"].includes(url.protocol))
      throw Error("地址协议无效");
    const response = await fetcher(url, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(config.key ? { Authorization: "Bearer " + config.key } : {}),
      },
      body: JSON.stringify({
        model: config.model,
        stream: true,
        messages: [
          {
            role: "system",
            content:
              "你是温和的日常陪伴助手。不要诊断、开药或提供危险健康建议。仅使用授权资料：" +
              JSON.stringify(context),
          },
          { role: "user", content: text },
        ],
      }),
    });
    if (!response.ok)
      throw Error(
        response.status === 401 ? "密钥失效" : `接口返回 ${response.status}`,
      );
    let answer = "";
    const type = response.headers.get("content-type") || "";
    if (type.includes("text/event-stream")) {
      const reader = response.body.getReader(),
        decoder = new TextDecoder();
      let buffer = "";
      const line = (s) => {
        if (!s.startsWith("data:")) return;
        const data = s.slice(5).trim();
        if (!data || data === "[DONE]") return;
        try {
          const chunk = JSON.parse(data).choices?.[0]?.delta?.content || "";
          answer += chunk;
          onChunk(answer);
        } catch {
          /* Partial or unsupported event is ignored. */
        }
      };
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop();
        lines.forEach(line);
      }
      buffer += decoder.decode();
      line(buffer);
    } else {
      const data = await response.json();
      answer = data.choices?.[0]?.message?.content || "";
      onChunk(answer);
    }
    if (!answer.trim()) throw Error("模型未返回文本");
    if (!guard({ title: answer }, profile))
      return fallback("模型回应触发安全护栏，已切换本地建议");
    return {
      text: answer,
      actions: extractActions(answer, profile),
      reason: "联网回应",
    };
  } catch (err) {
    if (signal?.aborted) throw Error("请求已取消");
    return fallback(
      controller.signal.aborted
        ? "连接超时，已使用本地建议"
        : `连接不可用（${err.message}），已使用本地建议`,
    );
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", cancel);
  }
}
