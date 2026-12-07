export const populations = [
  ["student", "高压备考学生", 17, 60],
  ["fitness", "规律训练健身者", 28, 74],
  ["teen", "青春期青少年", 14, 49],
  ["senior", "慢性调理老年人", 70, 62],
  ["loss", "温和减脂人群", 35, 82],
  ["gain", "力量增肌人群", 26, 72],
];
export function sample(kind, profileId, now = Date.now()) {
  const entry = populations.find((x) => x[0] === kind) || populations[0];
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const midnight = start.getTime(),
    rows = [];
  const add = (type, value, timestamp) => rows.push({ type, value, timestamp });
  for (let h = 0; h < 24; h++)
    add(
      "heartRate",
      Math.round(64 + Math.sin(h / 3) * 6 + (h === 17 ? 35 : 0)),
      now - (23 - h) * 3600000,
    );
  add("sleep", kind === "student" ? 6 : 8, midnight + 7 * 3600000);
  add("steps", kind === "senior" ? 4200 : 7800, now);
  add("weight", entry[3], now - 2 * 86400000);
  if (kind !== "teen") add("bodyFat", 22, now - 9 * 86400000);
  add("mood", 3, now - 7200000);
  add("energy", 4, now - 7200000);
  add("fatigue", kind === "fitness" ? 4 : 2, now - 7200000);
  const activities = [
    ["sleep", "夜间睡眠", midnight - 3600000, midnight + 7 * 3600000],
    [
      "meal",
      "早餐 · 燕麦牛奶鸡蛋",
      midnight + 8 * 3600000,
      midnight + 8.5 * 3600000,
    ],
    [
      "study",
      "专注学习 / 工作",
      midnight + 9 * 3600000,
      midnight + 11 * 3600000,
    ],
    [
      "meal",
      "午餐 · 米饭鸡肉时蔬",
      midnight + 12 * 3600000,
      midnight + 12.5 * 3600000,
    ],
    [
      "exercise",
      "散步 / 训练",
      midnight + 17 * 3600000,
      midnight + 17.5 * 3600000,
    ],
    [
      "meal",
      "晚餐 · 杂粮鱼肉蔬菜",
      midnight + 18 * 3600000,
      midnight + 18.5 * 3600000,
    ],
  ].map(([type, label, start, end], i) => ({
    id: profileId + ":demo:activity:" + i,
    profileId,
    type,
    label,
    start,
    end,
    timestamp: start,
    source: "demo",
  }));
  return { rows, activities };
}
