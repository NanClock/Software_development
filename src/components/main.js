import { escapeHTML as e, SOURCES } from "../core/data.js";
export const esc = e;
export function timeline(records, activities, now) {
  const start = now - 86400000,
    points = records
      .filter(
        (r) =>
          r.type === "heartRate" && r.timestamp >= start && r.timestamp <= now,
      )
      .map(
        (r) =>
          `${((r.timestamp - start) / 86400000) * 600},${130 - (r.value - 40) / 2}`,
      )
      .join(" ");
  return `<svg class="timeline" viewBox="0 0 600 175" role="img" aria-label="过去24小时心率、活动与情绪时间线"><path d="M0 130H600" stroke="#dce4de"/><polyline points="${points}" fill="none" stroke="#277b6c" stroke-width="2"/>${activities
    .filter((a) => a.end > start && a.start <= now)
    .map(
      (a) =>
        `<rect x="${Math.max(0, ((a.start - start) / 86400000) * 600)}" y="140" width="${Math.max(2, ((Math.min(now, a.end) - Math.max(start, a.start)) / 86400000) * 600)}" height="10" rx="3" fill="${a.type === "sleep" ? "#648195" : "#c2b68c"}"><title>${e(a.label)}</title></rect>`,
    )
    .join("")}${records
    .filter(
      (r) => r.type === "mood" && r.timestamp >= start && r.timestamp <= now,
    )
    .map(
      (r) =>
        `<circle cx="${((r.timestamp - start) / 86400000) * 600}" cy="${125 - r.value * 15}" r="4" fill="#a06c25"><title>心情 ${r.value}/5</title></circle>`,
    )
    .join(
      "",
    )}<text x="0" y="170">24小时前</text><text x="540" y="170">现在</text></svg>`;
}
export function metricCards(records, profile = {}) {
  const displayRecords = [...records];
  if (
    !records.some((r) => r.type === "weight") &&
    Number.isFinite(profile.weight) &&
    profile.weightTime
  )
    displayRecords.push({
      type: "weight",
      value: profile.weight,
      timestamp: profile.weightTime,
      source: "measured",
    });
  return [
    "heartRate",
    "sleep",
    "steps",
    "weight",
    ...(records.some((r) => r.type === "bodyFat") ? ["bodyFat"] : []),
  ]
    .map((type) => {
      const r = displayRecords
        .filter((r) => r.type === type)
        .sort((a, b) => b.timestamp - a.timestamp)[0];
      return `<div><small>${{ heartRate: "心率 · bpm", sleep: "睡眠 · 小时", steps: "步数", weight: "体重 · kg", bodyFat: "体脂 · %" }[type]}</small><h2>${r ? e(r.value) : "—"} <span class="pill">${SOURCES[r?.source || "missing"]}</span></h2>${r ? `<small>${new Date(r.timestamp).toLocaleString()}</small>` : ""}</div>`;
    })
    .join("");
}
