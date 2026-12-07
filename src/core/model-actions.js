import { guard } from "./planning.js";
export function extractActions(text, profile) {
  const chunks = [
    ...String(text).matchAll(/```(?:json)?\s*([\s\S]*?)```/g),
  ].map((m) => m[1]);
  if (!chunks.length) chunks.push(text);
  for (const chunk of chunks) {
    try {
      const data = JSON.parse(chunk),
        rows = Array.isArray(data) ? data : data.actions;
      if (!Array.isArray(rows)) continue;
      return rows.slice(0, 8).flatMap((a) => {
        if (
          !a ||
          !["减压", "作息锻炼", "三餐饮食", "兴趣探索"].includes(a.category) ||
          typeof a.title !== "string" ||
          a.title.length > 200 ||
          typeof a.reason !== "string" ||
          a.reason.length > 500
        )
          return [];
        if (
          a.duration !== undefined &&
          (!Number.isFinite(a.duration) || a.duration < 1 || a.duration > 120)
        )
          return [];
        const action = {
          title: a.title,
          category: a.category,
          reason: a.reason,
          ...(a.duration !== undefined ? { duration: a.duration } : {}),
          ...(a.calories !== undefined ? { calories: a.calories } : {}),
        };
        return guard(action, profile) ? [action] : [];
      });
    } catch {
      /* Unstructured answers contain no executable actions. */
    }
  }
  return [];
}
