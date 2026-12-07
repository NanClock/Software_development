const clamp = (n) => Math.max(0, Math.min(100, n));
export function latest(records, type, now = Date.now()) {
  return records
    .filter(
      (r) =>
        r.type === type &&
        Number.isFinite(r.value) &&
        r.timestamp <= now &&
        r.timestamp >= now - 86400000,
    )
    .sort((a, b) => b.timestamp - a.timestamp)[0]?.value;
}
export function stressReference(records, age = 28, now = Date.now()) {
  const heartRate = latest(records, "heartRate", now),
    sleep = latest(records, "sleep", now),
    steps = latest(records, "steps", now);
  const minimumSleep = age <= 12 ? 9 : age < 18 ? 8 : 7;
  // Product heuristic; not a validated physiological/clinical stress estimator.
  const parts = [
    heartRate === undefined ? null : clamp((heartRate - 60) * 2),
    sleep === undefined ? null : clamp((minimumSleep - sleep) * 25),
    steps === undefined ? null : steps > 20000 ? 35 : steps < 1500 ? 20 : 5,
  ];
  const weights = [0.4, 0.5, 0.1],
    total = weights.reduce((n, w, i) => n + (parts[i] === null ? 0 : w), 0);
  const value = total
    ? Math.round(
        parts.reduce((n, p, i) => n + (p ?? 0) * weights[i], 0) / total,
      )
    : null;
  const complete = parts.every((p) => p !== null),
    level =
      value === null
        ? "missing"
        : value <= 25
          ? "calm"
          : value <= 50
            ? "light"
            : value <= 75
              ? "moderate"
              : "high";
  const labels = {
    missing: ["🌱", "等待记录", "输入心率、步数和昨晚睡眠，开始观察。"],
    calm: [
      "😌",
      complete ? "Perfect Day" : "轻松的迹象",
      "留一点空间，保持舒服的节奏。",
    ],
    light: ["🙂", "节奏平稳", "忙碌之间，安排一小段休息。"],
    moderate: ["🌤️", "该缓一缓了", "试试五分钟慢呼吸，减少连续久坐。"],
    high: ["🫧", "给自己一点放松", "今天优先休息，暂停高强度安排。"],
  };
  return {
    value,
    level,
    complete,
    emoji: labels[level][0],
    label: labels[level][1],
    advice: labels[level][2],
    heartRate,
    sleep,
    steps,
    minimumSleep,
    parts,
  };
}
export function bodyEstimate(p) {
  if (
    !Number.isFinite(p.height) ||
    !Number.isFinite(p.weight) ||
    p.height <= 0 ||
    p.weight <= 0
  )
    return {
      bmi: null,
      bodyFat: null,
      label: "等待身高体重",
      emoji: "🌱",
      category: "missing",
    };
  const bmi = p.weight / (p.height / 100) ** 2;
  if (p.age < 20)
    return {
      bmi,
      bodyFat: null,
      label: "发育期 · 不作成人分级",
      emoji: "🌱",
      category: "growing",
      note: "青少年需按年龄与性别的BMI百分位评估，不据此建议减重。",
    };
  const raw =
    1.2 * bmi + 0.23 * p.age - 10.8 * (p.sex === "male" ? 1 : 0) - 5.4;
  const category =
    bmi < 18.5 ? "under" : bmi < 25 ? "balanced" : bmi < 30 ? "over" : "high";
  const labels = {
    under: ["偏瘦", "🍃"],
    balanced: ["适宜范围", "🌿"],
    over: ["偏高", "🌤️"],
    high: ["较高", "🧡"],
  };
  return {
    bmi,
    bodyFat: raw >= 3 && raw <= 65 ? raw : null,
    category,
    label: labels[category][0],
    emoji: labels[category][1],
    note: "体型标签依据成人BMI，体脂为Deurenberg公式粗估；个体与人群误差明显，肌肉量高者尤其不宜只看BMI。",
  };
}
export function personalSuggestions(p, records) {
  const stress = stressReference(records, p.age),
    body = bodyEstimate(p),
    list = [];
  const add = (category, title, reason, duration, extra = {}) =>
    list.push({ category, title, reason, duration, ...extra });
  if (stress.sleep !== undefined && stress.sleep < stress.minimumSleep)
    add(
      "作息锻炼",
      "今晚给睡眠多留一点时间",
      `记录睡眠${stress.sleep}小时，低于本年龄段参考下限${stress.minimumSleep}小时。先减轻日程，逐步固定入睡时间。`,
      15,
    );
  if (stress.value > 50) add("减压", "五分钟舒缓呼吸", stress.advice, 5);
  if (body.category === "over" || body.category === "high") {
    add(
      "三餐饮食",
      "先调整一餐的搭配",
      "保持规律三餐，用蔬菜和优质蛋白搭配主食，减少含糖饮料；避免极端节食。",
      10,
    );
    add(
      "作息锻炼",
      "饭后轻松走一走",
      p.age >= 65
        ? "选择平坦路线，以能轻松交谈的速度进行，感到不适就停止。"
        : "从10分钟舒适散步开始，根据体感逐步增加。",
      10,
    );
  }
  if (body.category === "under")
    add(
      "三餐饮食",
      "规律进餐，补充充足营养",
      "不设置热量缺口；若近期体重非自主下降，请咨询专业人员。",
      10,
    );
  if (
    stress.steps !== undefined &&
    stress.steps < 1500 &&
    !list.some((a) => a.category === "作息锻炼")
  )
    add(
      "作息锻炼",
      "从短距离散步开始",
      "今天活动较少，起身走几分钟，不必追求步数。",
      5,
    );
  if (!list.length)
    add(
      "兴趣探索",
      stress.complete ? "留住今天的好状态" : "先补齐今天的记录",
      stress.complete
        ? "按自己的节奏，试试自然观察或欣赏一段器乐。"
        : "在右侧手表填写睡眠、心率与步数，建议会随记录调整。",
      5,
    );
  return list.slice(0, 3);
}
