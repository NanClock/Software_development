import { createStore, generation } from "./state/store.js";
import {
  openDatabase,
  all,
  put,
  transaction,
  STORES,
  backup,
  restore,
  deleteProfile,
  preference,
} from "./platform/database.js";
import { cleanRecords, validateProfile, splitSleep } from "./core/data.js";
import { score, statistics, association } from "./core/scoring.js";
import { plans } from "./core/planning.js";
import { sample, populations } from "./demo/samples.js";
import { importFile } from "./platform/importer.js";
import { converse, contextFor } from "./platform/llm.js";
import { sessionId, sessionMessages } from "./core/chat-history.js";
import { chatView } from "./components/chat.js";
import { esc as e, timeline, metricCards } from "./components/main.js";
import { watchView } from "./watch/watch.js";
import { stressReference, personalSuggestions } from "./core/wellness.js";
import {
  wellnessHero,
  recommendationView,
  gauge,
} from "./components/wellness.js";
import {
  updatePreference,
  profileWithMeasurements,
} from "./core/preferences.js";
const app = document.querySelector("#app"),
  epoch = generation();
let db,
  request,
  watchPage = 0,
  variant = 0;
const state = createStore({
  profiles: [],
  profile: null,
  metrics: [],
  activities: [],
  plans: [],
  conversations: [],
  validation: [],
  page: "今日全景",
  watch: true,
  large: preference("large") || false,
  quiet: preference("quiet") || false,
  privacy: preference("privacy") || {},
  notice: "",
  busy: false,
  stream: "",
});
const uid = () => crypto.randomUUID(),
  stamp = () => Date.now();
function row(extra) {
  const p = state.get().profile;
  return { id: uid(), profileId: p.id, timestamp: stamp(), ...extra };
}
function notify(text) {
  state.set({ notice: text });
}
async function load(id) {
  const token = epoch.next();
  request?.abort();
  state.set({ busy: false, stream: "" });
  const profiles = await all(db, "profiles");
  const profile = profiles.find((p) => p.id === id) || profiles[0] || null;
  const tables = {};
  await Promise.all(
    STORES.slice(1).map(
      async (n) =>
        (tables[n] = (await all(db, n)).filter(
          (r) => r.profileId === profile?.id,
        )),
    ),
  );
  if (!epoch.valid(token)) return;
  preference("selected", profile?.id);
  state.set({
    profiles,
    profile: profile ? profileWithMeasurements(profile, tables.metrics) : null,
    ...tables,
    ...(state.get().profile?.id !== profile?.id
      ? { historySession: null, showChatHistory: false }
      : {}),
  });
}
function render() {
  const s = state.get(),
    p = s.profile,
    sc = score(s.metrics, p?.calibration),
    stats = statistics(s.validation);
  document.body.classList.toggle("large", s.large);
  app.innerHTML = `<div class="shell" style="${s.watch ? "" : "grid-template-columns:220px minmax(0,1fr)"}"><aside class="sidebar"><div class="brand">缓缓<span class="eyebrow"> DAY</span></div><small>把日子过得轻一点</small><label>本地个人档案<select id="profile-select" aria-label="切换档案"><option value="">请选择档案</option>${s.profiles.map((x) => `<option value="${x.id}" ${p?.id === x.id ? "selected" : ""}>${e(x.name)}</option>`).join("")}</select></label><div class="row"><button data-action="new-profile">＋ 新建</button>${p ? '<button data-action="edit-profile">编辑</button>' : ""}</div><nav>${["今日全景", "App建议", "聊一聊", "数据与档案", "自主控制", "体验验证"].map((n) => `<button class="${s.page === n ? "active" : ""}" data-action="page" data-value="${n}">${n}</button>`).join("")}</nav><small>本地优先 · 无需登录<br>健康数据仅在此设备保存</small><p class="spacer"><button data-action="large">${s.large ? "标准字号" : "大字号模式"}</button></p></aside><main class="main"><header class="top"><div><div class="eyebrow">YOUR GENTLE EVERYDAY</div><h1>${s.page === "今日全景" ? "今天，也照顾一下自己" : s.page}</h1><span class="muted">${p ? e(p.name) + " · " + p.age + "岁 · " + e(p.tags.join(" / ")) : "从一份本地档案开始，慢慢了解自己。"}</span></div><button data-action="watch">${s.watch ? "收起" : "展开"}模拟手表</button></header>${s.notice ? `<div role="status" class="notice">${e(s.notice)}</div>` : ""}${!p ? `<section class="card"><h2>欢迎来到缓缓</h2><p>新建档案，或恢复已有备份。你也可以在新建后载入六类演示数据。</p><button class="primary" data-action="new-profile">创建我的档案</button><button data-action="restore">恢复备份</button></section>` : content(s, sc, stats)}</main>${s.watch ? `<aside class="watch-side"><div class="row"><small>模拟穿戴 · 实时同步</small><button data-action="watch">收起</button></div><div class="watch">${watchView(watchPage, { stress: stressReference(s.metrics, p?.age), score: sc.value, quiet: s.quiet })}<div class="watch-nav">${["状态", "随手记", "提醒", "互动"].map((t, i) => `<button data-action="watch-page" data-value="${i}">${t}</button>`).join("")}</div></div><p class="muted">轻一点记录，少一点打扰。</p></aside>` : ""}</div><dialog id="modal"></dialog><input class="hidden" type="file" id="file-import" accept=".json,.csv"><input class="hidden" type="file" id="file-restore" accept=".json">`;
}
function content(s, sc, stats) {
  const p = s.profile;
  if (s.page === "App建议")
    return recommendationView({
      ...s,
      suggestions: personalSuggestions(p, s.metrics),
    });
  if (s.page === "今日全景")
    return `${wellnessHero(p, s.metrics)}<section class="card"><div class="row">${gauge(sc.value, sc.value === null ? "还没有足够数据" : "当下身心状态", "综合恢复参考 · 缺测不扣分")}</div><div class="grid">${metricCards(s.metrics, p)}</div></section><section class="card"><h2>过去24小时 · 生活的节奏</h2><small>松石绿：心率　灰蓝：睡眠　浅褐：活动　琥珀：心情</small>${timeline(s.metrics, s.activities, stamp())}<div class="toolbar"><button data-action="manual">＋ 补录数据</button><button data-action="import">导入 CSV / JSON</button><select id="demo-select" aria-label="演示人群"><option value="">载入演示样本…</option>${populations.map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></div></section><section class="card"><h2>分数从哪里来</h2>${["睡眠恢复", "心率平稳", "活动均衡", "情绪精力"].map((n, i) => `<p>${n}：${sc.dimensions[i] === null ? "暂缺" : Math.round(sc.dimensions[i]) + "分"} · 有效权重 ${Math.round(sc.weights[i] * 100)}%</p>`).join("")}<p>校准偏移 ${sc.offset.toFixed(1)} 分；最近体感反馈随时间衰减。</p><p>${
      association(
        "exercise",
        s.validation
          .filter((r) => r.kind === "observation")
          .sort((a, b) => a.timestamp - b.timestamp),
        s.activities,
      ).label
    }。关联不代表因果，生活多因素都可能影响状态。</p><p>这与你此刻的感受接近吗？</p><div class="row"><button data-action="feedback" data-value="yes">基本一致</button><button data-action="feedback" data-value="no">我想修正</button></div></section>`;
  if (s.page === "聊一聊") return chatView(s);
  if (s.page === "数据与档案")
    return `<section class="card"><h2>只属于这台设备的数据</h2><div class="toolbar"><button data-action="manual">补录指标</button><button data-action="activity">记录活动 / 睡眠</button><button data-action="import">导入健康数据</button><button data-action="backup">下载全库备份</button><button data-action="restore">恢复备份</button><button data-action="delete-profile">删除当前档案</button></div><p class="muted">CSV 表头：type,value,timestamp。支持 heartRate、sleep、steps、weight、bodyFat、mood、energy、fatigue；JSON 为同字段数组。时间使用 ISO8601 或毫秒时间戳。</p><div class="scroll"><table><thead><tr><th>指标</th><th>数值</th><th>测量时间</th><th>来源</th><th>操作</th></tr></thead><tbody>${s.metrics.map((r) => `<tr><td>${e(r.type)}</td><td>${r.value}</td><td>${new Date(r.timestamp).toLocaleString()}</td><td>${e(r.source)}</td><td><button data-action="edit-record" data-value="${r.id}">修改</button><button data-action="delete-record" data-value="${r.id}">删除</button></td></tr>`).join("")}</tbody></table></div></section>`;
  if (s.page === "体验验证")
    return `<div class="grid">${[
      [
        "分析一致率",
        stats.agreement === null ? "暂无反馈" : stats.agreement + "%",
      ],
      [
        "行动完成率",
        stats.completion === null ? "暂无行动" : stats.completion + "%",
      ],
      ["互动次数", stats.interactions],
      ["前后体感改善均值", stats.improvement.toFixed(1) + "分"],
    ]
      .map(
        ([k, v]) =>
          `<section class="card"><h2>${k}</h2><div class="score">${v}</div></section>`,
      )
      .join("")}</div><p>仅反映本地试用反馈，不构成临床有效性证据。</p>`;
  const config = preference("llm") || {};
  return `<section class="card"><h2>提醒与隐私，由你掌握</h2><label><span><input id="quiet" type="checkbox" ${s.quiet ? "checked" : ""}> 静默所有轻提醒</span></label><h3>允许发送给联网模型的字段（默认全关）</h3><div class="grid">${["age", "sex", "height", "weight", "bodyFat", "tags", "heartRate", "sleep", "steps", "mood", "energy", "fatigue", "plans", "history"].map((k) => `<label><span><input data-privacy="${k}" type="checkbox" ${s.privacy[k] ? "checked" : ""}> ${e(k)}</span></label>`).join("")}</div></section><section class="card"><h2>DeepSeek 智能陪伴</h2><p>接口与模型已预设，仅需在本机输入密钥。</p><button data-action="connect-model">${config.key ? "更新 DeepSeek 密钥" : "连接 DeepSeek"}</button><p class="muted">密钥保存在当前浏览器，不进入 Git 或健康备份。</p></section>`;
}
function connectDeepSeek() {
  dialog(
    '<h2>连接 DeepSeek</h2><p>已配置官方接口与 deepseek-flash。仅在此本机密码框输入API密钥，不要发到聊天。</p><label>DeepSeek API密钥<input name="key" type="password" autocomplete="off" required></label><label><span><input name="share" type="checkbox"> 允许本次接入使用年龄、身高体重、近24小时心率/步数/睡眠与最近对话；可在自主控制中逐项撤回。</span></label>',
    async (f) => {
      const key = String(f.get("key")).trim();
      if (!key) throw Error("请输入密钥");
      preference("llm", {
        url: "https://api.deepseek.com/chat/completions",
        model: "deepseek-flash",
        key,
        timeout: 30000,
      });
      if (f.get("share")) {
        const privacy = {
          ...state.get().privacy,
          age: true,
          sex: true,
          height: true,
          weight: true,
          heartRate: true,
          steps: true,
          sleep: true,
          history: true,
        };
        preference("privacy", privacy);
        state.set({ privacy });
      }
      notify("DeepSeek 已配置；发送消息即可验证联网。");
    },
  );
}
function watchInput() {
  const p = state.get().profile;
  if (!p) return notify("请先新建档案");
  dialog(
    '<h2>手表数据随手记</h2><p>心率与步数填当前/今日记录，睡眠填昨晚总时长。</p><label>心率 bpm<input name="heartRate" type="number" min="30" max="230"></label><label>今日步数<input name="steps" type="number" min="0" max="150000"></label><label>昨晚睡眠（小时）<input name="sleep" type="number" min="0" max="16" step=".1"></label>',
    async (f) => {
      const rows = ["heartRate", "steps", "sleep"]
        .filter((type) => f.get(type) !== "")
        .map((type) => ({ type, value: f.get(type), timestamp: stamp() }));
      if (!rows.length) throw Error("至少填写一项");
      const result = cleanRecords(rows, p.id, "measured");
      if (result.errors.length) throw Error(result.errors.join("；"));
      await transaction(db, ["metrics"], "readwrite", (tx) =>
        result.valid.forEach((r) => tx.objectStore("metrics").put(r)),
      );
      await load(p.id);
      notify("手表数据已保存，压力参考与App建议已更新");
    },
  );
}
function dialog(html, onSubmit) {
  const d = document.querySelector("#modal");
  d.innerHTML = `<form id="modal-form">${html}<div class="row"><button class="primary">保存</button><button type="button" id="close-dialog">取消</button></div><p id="form-error" role="alert"></p></form>`;
  d.querySelector("#close-dialog").onclick = () => d.close();
  d.querySelector("form").onsubmit = async (ev) => {
    ev.preventDefault();
    try {
      await onSubmit(new FormData(ev.target));
      d.close();
    } catch (err) {
      const target = document.querySelector("#form-error");
      if (target) target.textContent = err.message;
      else notify(err.message);
    }
  };
  d.showModal();
}
function profileDialog(edit = false) {
  const p = edit ? state.get().profile : {};
  dialog(
    `<h2>${edit ? "编辑" : "新建"}本地档案</h2><label>名称<input name="name" required maxlength="60" value="${e(p.name || "")}"></label><div class="grid"><label>年龄<input name="age" type="number" required min="6" max="110" value="${p.age || 28}"></label><label>生理性别<select name="sex"><option value="male">男</option><option value="female" ${p.sex === "female" ? "selected" : ""}>女</option></select></label><label>身高 cm<input name="height" type="number" required min="80" max="230" value="${p.height || 170}"></label><label>体重 kg<input name="weight" type="number" step=".1" min="20" max="350" value="${p.weight || ""}"></label><p class="muted">体脂依据BMI、年龄与性别自动粗估，不需要填写。</p><label>测量日期<input name="measurement" type="datetime-local" required value="${localDate(p.weightTime || stamp())}"></label><label>入睡<input name="bedtime" type="time" value="${p.bedtime || "23:00"}"></label><label>起床<input name="wake" type="time" value="${p.wake || "07:00"}"></label></div><label>每周可用运动时段<input name="availability" value="${e(p.availability || "周二、周四、周末")}"></label><label>忌口与过敏源<input name="allergies" value="${e(p.allergies || "")}"></label><p>人群标签（可复选）</p><div class="row">${populations.map(([k, n]) => `<label><span><input name="tags" type="checkbox" value="${k}" ${p.tags?.includes(k) ? "checked" : ""}>${n}</span></label>`).join("")}</div>`,
    async (f) => {
      const id = p.id || uid(),
        time = Date.parse(f.get("measurement"));
      const profile = validateProfile({
        ...p,
        id,
        profileId: id,
        timestamp: stamp(),
        name: f.get("name").trim(),
        age: Number(f.get("age")),
        height: Number(f.get("height")),
        sex: f.get("sex"),
        weight: f.get("weight") ? Number(f.get("weight")) : null,
        bodyFat: p.bodyFat ?? null,
        weightTime: time,
        bodyFatTime: p.bodyFatTime ?? null,
        bedtime: f.get("bedtime"),
        wake: f.get("wake"),
        availability: f.get("availability"),
        allergies: f.get("allergies"),
        tags: f.getAll("tags"),
      });
      await put(db, "profiles", profile);
      await load(id);
    },
  );
}
function localDate(n) {
  const d = new Date(n);
  return new Date(n - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function manual(existing) {
  dialog(
    `<h2>补录 / 修改实测指标</h2><label>指标<select name="type">${Object.keys({
      heartRate: 1,
      sleep: 1,
      steps: 1,
      weight: 1,
      mood: 1,
      energy: 1,
      fatigue: 1,
    })
      .map(
        (t) =>
          `<option ${existing?.type === t ? "selected" : ""}>${t}</option>`,
      )
      .join(
        "",
      )}</select></label><label>数值<input name="value" type="number" step="any" required value="${existing?.value ?? ""}"></label><label>实际测量时间<input name="timestamp" type="datetime-local" required value="${localDate(existing?.timestamp || stamp())}"></label>`,
    async (f) => {
      const p = state.get().profile;
      const result = cleanRecords(
        [
          {
            type: f.get("type"),
            value: f.get("value"),
            timestamp: f.get("timestamp"),
          },
        ],
        p.id,
        "measured",
      );
      if (result.errors.length) throw Error(result.errors.join("；"));
      await transaction(db, ["metrics"], "readwrite", (tx) => {
        if (existing) tx.objectStore("metrics").delete(existing.id);
        result.valid.forEach((r) => tx.objectStore("metrics").put(r));
      });
      await load(p.id);
    },
  );
}
async function saveDemo(kind) {
  const p = state.get().profile,
    token = epoch.current();
  const data = sample(kind, p.id),
    clean = cleanRecords(data.rows, p.id, "demo");
  await transaction(db, ["metrics", "activities"], "readwrite", (tx) => {
    for (const name of ["metrics", "activities"]) {
      const s = tx.objectStore(name);
      s.openCursor().onsuccess = (ev) => {
        const c = ev.target.result;
        if (c) {
          if (c.value.profileId === p.id && c.value.source === "demo")
            c.delete();
          c.continue();
        } else
          (name === "metrics" ? clean.valid : data.activities).forEach((r) =>
            s.put(r),
          );
      };
    }
  });
  if (epoch.valid(token)) await load(p.id);
}
async function feedback(agree) {
  const p = state.get().profile,
    sc = score(state.get().metrics, p.calibration);
  if (sc.base === null) return notify("请先录入数据或载入演示样本");
  const actual = agree
    ? sc.value
    : Number(prompt("此刻体感0–100分", String(sc.value)));
  if (!Number.isFinite(actual) || actual < 0 || actual > 100) return;
  await put(db, "profiles", {
    ...p,
    calibration: { delta: actual - sc.base, timestamp: stamp() },
  });
  await put(db, "validation", row({ kind: "feedback", agree }));
  await load(p.id);
}
async function mood(value) {
  const p = state.get().profile;
  const rows = cleanRecords(
    ["mood", "energy"].map((type) => ({ type, value, timestamp: stamp() })),
    p.id,
    "measured",
  ).valid;
  await transaction(db, ["metrics", "validation"], "readwrite", (tx) => {
    rows.forEach((r) => tx.objectStore("metrics").put(r));
    tx.objectStore("validation").put(
      row({ kind: "observation", value: (value - 1) * 25 }),
    );
  });
  await load(p.id);
}
async function chat(text) {
  if (!text.trim() || state.get().busy) return;
  const s = state.get(),
    p = s.profile,
    token = epoch.current();
  if (!preference("llm")?.key) {
    connectDeepSeek();
    return;
  }
  await put(
    db,
    "conversations",
    row({ role: "user", text, sessionId: sessionId(p) }),
  );
  if (!epoch.valid(token)) return;
  await load(p.id);
  if (sessionId(state.get().profile) !== sessionId(p)) return;
  state.set({ historySession: null });
  const active = epoch.current();
  request = new AbortController();
  state.set({ busy: true });
  const result = await converse({
    config: preference("llm"),
    context: contextFor(
      p,
      s.metrics,
      s.plans,
      sessionMessages(s.conversations, sessionId(p)),
      s.privacy,
    ),
    profile: p,
    text,
    signal: request.signal,
    onChunk: (stream) => {
      if (epoch.valid(active)) state.set({ stream });
    },
  }).catch(() => null);
  if (!epoch.valid(active)) return;
  if (result) {
    await put(db, "conversations", {
      id: uid(),
      profileId: p.id,
      timestamp: stamp(),
      role: "assistant",
      sessionId: sessionId(p),
      text: result.text,
    });
    await load(p.id);
    notify(result.reason);
  } else state.set({ busy: false, stream: "" });
}
app.addEventListener("click", async (ev) => {
  const b = ev.target.closest("[data-action]");
  if (!b) return;
  const action = b.dataset.action,
    value = b.dataset.value,
    s = state.get();
  try {
    if (action === "page") state.set({ page: value });
    else if (action === "large") {
      preference("large", !s.large);
      state.set({ large: !s.large });
    } else if (action === "watch") state.set({ watch: !s.watch });
    else if (action === "watch-page" || action === "watch-next") {
      watchPage = action === "watch-next" ? 1 : Number(value);
      render();
    } else if (action === "new-profile" || action === "edit-profile")
      profileDialog(action === "edit-profile");
    else if (action === "manual") manual();
    else if (action === "chat-history")
      state.set({ showChatHistory: !s.showChatHistory });
    else if (action === "chat-open")
      state.set({
        historySession: value === sessionId(s.profile) ? null : value,
      });
    else if (action === "chat-current") state.set({ historySession: null });
    else if (action === "chat-clear") {
      epoch.next();
      request?.abort();
      await put(db, "profiles", { ...s.profile, chatSessionId: uid() });
      state.set({ historySession: null, busy: false, stream: "" });
      await load(s.profile.id);
      notify("已清空当前对话，上下文已重置；旧对话可在历史记录中查看。");
    } else if (action === "chat-delete") {
      if (!confirm("永久删除这段对话？删除后无法在历史记录中恢复。")) return;
      epoch.next();
      request?.abort();
      await transaction(db, ["conversations"], "readwrite", (tx) => {
        const store = tx.objectStore("conversations");
        store.openCursor().onsuccess = (ev) => {
          const cursor = ev.target.result;
          if (cursor) {
            if (
              cursor.value.profileId === s.profile.id &&
              (cursor.value.sessionId || "legacy") === value
            )
              cursor.delete();
            cursor.continue();
          }
        };
      });
      state.set({ historySession: null, busy: false, stream: "" });
      await load(s.profile.id);
      notify("该对话已永久删除");
    } else if (action === "connect-model") connectDeepSeek();
    else if (action === "watch-input") watchInput();
    else if (action === "edit-record")
      manual(s.metrics.find((r) => r.id === value));
    else if (action === "delete-record") {
      await transaction(db, ["metrics"], "readwrite", (tx) =>
        tx.objectStore("metrics").delete(value),
      );
      await load(s.profile.id);
    } else if (action === "import")
      document.querySelector("#file-import").click();
    else if (action === "restore")
      document.querySelector("#file-restore").click();
    else if (action === "backup") {
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(await backup(db))], {
          type: "application/json",
        }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = "gentle-day-backup.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } else if (action === "delete-profile") {
      if (confirm("删除当前档案及其所有健康记录？请先备份。")) {
        await deleteProfile(db, s.profile.id);
        await load();
      }
    } else if (action === "feedback") await feedback(value === "yes");
    else if (action === "mood" && s.profile) await mood(Number(value));
    else if (action === "quiet") {
      preference("quiet", !s.quiet);
      state.set({ quiet: !s.quiet });
    } else if (action === "snooze") {
      preference("snooze", stamp() + 900000);
      notify("提醒已延后15分钟");
    } else if (action === "shuffle") {
      variant++;
      render();
    } else if (action === "cancel-chat") request?.abort();
    else if (action === "phrase" && s.profile) {
      state.set({ page: "聊一聊" });
      await chat(value);
    } else if (action === "activity") {
      dialog(
        '<h2>活动 / 跨午夜睡眠</h2><label>类型<select name="type"><option value="sleep">睡眠</option><option value="exercise">运动</option><option value="study">学习</option><option value="meal">用餐</option><option value="relax">休息</option></select></label><label>开始<input name="start" type="datetime-local" required></label><label>结束<input name="end" type="datetime-local" required></label>',
        async (f) => {
          const start = Date.parse(f.get("start")),
            end = Date.parse(f.get("end")),
            pieces = splitSleep(start, end);
          await transaction(
            db,
            ["activities", "metrics"],
            "readwrite",
            (tx) => {
              pieces.forEach((piece) =>
                tx.objectStore("activities").put(
                  row({
                    ...piece,
                    type: f.get("type"),
                    label: f.get("type"),
                    timestamp: piece.start,
                    source: "measured",
                  }),
                ),
              );
              if (f.get("type") === "sleep")
                tx.objectStore("metrics").put(
                  row({
                    type: "sleep",
                    value: (end - start) / 3600000,
                    timestamp: end,
                    source: "measured",
                  }),
                );
            },
          );
          await load(s.profile.id);
        },
      );
    } else if (action === "plan" || action === "quick-complete") {
      const [i, op] =
        action === "quick-complete" ? ["0", "完成"] : value.split(":");
      const a =
        action === "quick-complete"
          ? {
              category: "减压",
              title: "五分钟舒缓呼吸",
              reason: "轻松呼吸",
              duration: 5,
            }
          : personalSuggestions(s.profile, s.metrics)[Number(i)];
      let duration = a.duration;
      if (op === "修改") {
        const answer = prompt("时长（1–120分钟）", String(duration || 5));
        if (answer === null) return;
        duration = Number(answer);
        if (!Number.isFinite(duration) || duration < 1 || duration > 120)
          return notify("请填写1–120分钟");
      }
      const existing = s.plans.find((x) => x.title === a.title);
      const plan = {
        ...row(a),
        ...(existing ? { id: existing.id } : {}),
        duration,
        status: op,
      };
      await put(db, "profiles", {
        ...s.profile,
        preferences: updatePreference(s.profile.preferences, a.category, op),
      });
      await put(db, "plans", plan);
      await put(db, "validation", {
        ...row({
          kind: "action",
          completed: op === "完成",
          before: score(s.metrics).value,
        }),
        id: plan.id,
      });
      await load(s.profile.id);
      notify(op === "替换" ? a.alternative : "已记录：" + op);
    }
  } catch (err) {
    notify(err.message);
  }
});
app.addEventListener("change", async (ev) => {
  const el = ev.target,
    s = state.get();
  try {
    if (el.id === "profile-select") await load(el.value);
    else if (el.id === "demo-select" && el.value) await saveDemo(el.value);
    else if (el.dataset.privacy) {
      const privacy = { ...s.privacy, [el.dataset.privacy]: el.checked };
      preference("privacy", privacy);
      state.set({ privacy });
    } else if (el.id === "quiet") {
      preference("quiet", el.checked);
      state.set({ quiet: el.checked });
    } else if (el.id === "file-restore" && el.files[0]) {
      if (!confirm("恢复将替换本地全库数据，是否继续？")) return;
      await restore(db, JSON.parse(await el.files[0].text()));
      await load();
      notify("备份已完整恢复");
    } else if (el.id === "file-import" && el.files[0]) {
      const token = epoch.current(),
        id = s.profile.id;
      const result = await importFile(el.files[0], id);
      if (!epoch.valid(token)) return;
      await transaction(db, ["metrics"], "readwrite", (tx) =>
        result.valid.forEach((r) => tx.objectStore("metrics").put(r)),
      );
      await load(id);
      notify(
        `已导入 ${result.valid.length} 条；${result.errors.length} 条需核实。${result.errors.slice(0, 3).join("；")}`,
      );
    }
  } catch (err) {
    notify(err.message);
  }
});
app.addEventListener("submit", (ev) => {
  if (ev.target.id === "chat-form") {
    ev.preventDefault();
    chat(document.querySelector("#chat-text").value).catch((err) =>
      notify(err.message),
    );
  }
  if (ev.target.id === "llm-form") {
    ev.preventDefault();
    preference("llm", Object.fromEntries(new FormData(ev.target)));
    notify("配置已保存在本机");
  }
});
state.subscribe(render);
try {
  db = await openDatabase();
  await load(preference("selected"));
  try {
    const persisted = await navigator.storage?.persist?.();
    if (!persisted)
      notify(
        "浏览器未授予持久化保护，请定期导出备份；无痕窗口关闭后可能清除数据。",
      );
  } catch {
    notify("存储保护不可用，请定期备份。");
  }
} catch (err) {
  app.innerHTML = `<main class="main"><section class="card"><h1>本地存储暂不可用</h1><p>${e(err.message)}</p><p>请改用普通浏览器窗口并允许站点存储，然后重新打开。</p></section></main>`;
}
