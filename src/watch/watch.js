export function watchView(page, state) {
  if (page === 0)
    return `<small>此刻，与自己在一起</small><div class="watch-face">${state.stress.emoji}</div><div class="mini-ring"><strong>${state.stress.value ?? "—"}</strong><small>压力参考 · 规则估算</small></div><h3>${state.stress.label}</h3><p>${state.stress.advice}</p><button class="primary" data-action="watch-input">＋ 输入手表数据</button><p><button data-action="watch-next">记录此刻感受 →</button></p>`;
  if (page === 1)
    return `<h3>此刻感觉怎么样？</h3><p class="muted">心情与精力 · 1低—5高</p><div class="row">${[1, 2, 3, 4, 5].map((n) => `<button data-action="mood" data-value="${n}">${n}</button>`).join("")}</div>`;
  if (page === 2)
    return `<h3>留五分钟给自己</h3><p>${state.quiet ? "提醒已静默" : "试试轻柔呼吸，随时可以暂停。"}</p><div class="row"><button data-action="quick-complete">完成呼吸</button><button data-action="snooze">延后15分钟</button><button data-action="quiet">${state.quiet ? "恢复提醒" : "静默提醒"}</button></div>`;
  return `<h3>想聊些什么？</h3>${["今天有点累", "想调整晚餐", "想尝试新兴趣"].map((t) => `<p><button data-action="phrase" data-value="${t}">${t}</button></p>`).join("")}`;
}
