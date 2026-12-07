import { escapeHTML as e } from "../core/data.js";
import { bodyEstimate, stressReference } from "../core/wellness.js";
export function gauge(value, label, subtitle = "") {
  return `<div class="gauge-wrap"><div class="gauge" style="--progress:${value ?? 0}%" role="meter" aria-label="${e(label)}" ${value === null ? "" : `aria-valuenow="${value}"`} aria-valuemin="0" aria-valuemax="100"><div><strong>${value ?? "—"}</strong><small>/ 100</small></div></div><div><h2>${e(label)}</h2><p class="muted">${e(subtitle)}</p></div></div>`;
}
export function wellnessHero(p, records) {
  const s = stressReference(records, p.age),
    b = bodyEstimate(p);
  return `<div class="wellness-grid"><section class="card hero-card"><span class="eyebrow">TODAY'S BALANCE · 压力参考</span><div class="hero-emotion">${s.emoji}</div>${gauge(s.value, s.label, s.advice)}<small>规则估算 · 非临床压力测量。心率受运动、疾病与药物等影响；未提供HRV，不能替代手表厂商算法。${s.complete ? "" : "部分数据缺失，结论有限。"}</small></section><section class="card body-card"><span class="eyebrow">BODY INSIGHT · 身体概览</span><div class="body-heading"><span>${b.emoji}</span><h2>${e(b.label)}</h2></div><div class="body-numbers"><div><small>BMI</small><strong>${b.bmi?.toFixed(1) ?? "—"}</strong></div><div><small>估算体脂</small><strong>${b.bodyFat === null ? "—" : b.bodyFat.toFixed(1) + "%"}</strong></div></div><div class="bmi-track"><i style="left:${b.bmi === null ? 0 : Math.max(0, Math.min(100, ((b.bmi - 12) / 28) * 100))}%"></i></div><small>${e(b.note || "填写身高和体重后自动估算，无需手动输入体脂。")}</small></section></div>`;
}
export function recommendationView(s) {
  return `<div class="top"><div><span class="eyebrow">SMALL STEPS, YOUR CHOICE</span><h2>适合现在的 ${s.suggestions.length} 个小建议</h2><p class="muted">只留下与你今天有关的事。</p></div></div><div class="suggestion-grid">${s.suggestions
    .map((a, i) => {
      const saved = s.plans.find((p) => p.title === a.title);
      return `<section class="card suggestion"><span class="suggestion-icon">${{ 作息锻炼: "🌙", 三餐饮食: "🥗", 减压: "🫧", 兴趣探索: "🌿" }[a.category]}</span><span class="pill">${e(a.category)} · ${a.duration}分钟</span><h2>${e(a.title)}</h2><p>${e(a.reason)}</p><p class="action-status" role="status">${saved ? "✓ " + e(saved.status) : "由你决定，要不要试试"}</p><div class="toolbar">${["采纳", "完成", "修改", "忽略"].map((op) => `<button ${saved?.status === op ? 'class="selected" aria-pressed="true"' : 'aria-pressed="false"'} data-action="plan" data-value="${i}:${op}">${saved?.status === op ? "✓ " : ""}${op}</button>`).join("")}</div></section>`;
    })
    .join(
      "",
    )}</div><section class="card spacer"><h2>我的行动记录</h2>${s.plans.map((a) => `<p>✓ ${e(a.title)} · ${e(a.status)} ${a.duration ? e(a.duration) + "分钟" : ""}</p>`).join("") || '<p class="muted">采纳后，这里会保留你的选择。</p>'}</section>`;
}
