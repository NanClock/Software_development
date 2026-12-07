export function nutrition(p, now = Date.now()) {
  if (!Number.isFinite(p.weight) || !Number.isFinite(p.height)) return null;
  const bmr =
      10 * p.weight +
      6.25 * p.height -
      5 * p.age +
      (p.sex === "female" ? -161 : 5),
    minor = p.age < 18,
    underweight = p.weight / (p.height / 100) ** 2 < 18.5;
  const adjustment =
    minor || underweight
      ? 150
      : p.tags.includes("loss")
        ? -250
        : p.tags.includes("gain")
          ? 250
          : 0;
  const calories = Math.round(Math.max(bmr, bmr * 1.4 + adjustment));
  return {
    bmr: Math.round(bmr),
    calories,
    protein: Math.round((calories * 0.2) / 4),
    carbs: Math.round((calories * 0.5) / 4),
    fat: Math.round((calories * 0.3) / 9),
    method: "体重估算",
    bodyFatStale: !p.bodyFatTime || now - p.bodyFatTime > 7 * 86400000,
    minor,
    underweight,
  };
}
export function guard(action, p) {
  const n = nutrition(p);
  if (!action || typeof action.title !== "string") return false;
  const text = JSON.stringify(action);
  if (/断食|绝食|跳餐|催吐|脱水|极低热量|不吃饭/.test(text)) return false;
  if (p.age < 18 && /减重|减脂|节食|热量缺口/.test(text)) return false;
  if (
    p.age >= 65 &&
    (/跳跃|冲刺|高冲击|波比跳/.test(text) || action.intensity === "high")
  )
    return false;
  const calories = action.calories ?? action.nutrition?.calories;
  if (
    calories !== undefined &&
    (!Number.isFinite(calories) || !n || calories < n.bmr)
  )
    return false;
  return true;
}
import { mealPlan } from "./meals.js";
export function plans(p, state, records = [], variant = 0) {
  const fatigue = records
    .filter((r) => r.type === "fatigue")
    .sort((a, b) => b.timestamp - a.timestamp)[0]?.value;
  const tired = (state.value !== null && state.value < 50) || fatigue >= 4;
  const senior = p.age >= 65;
  const n = nutrition(p);
  const make = (category, title, reason, duration = 5, extra = {}) => ({
    category,
    title,
    reason,
    duration,
    ...extra,
  });
  const list = [
    make(
      "减压",
      variant % 2 ? "听五分钟自然白噪音" : "五分钟舒缓呼吸",
      p.tags.includes("student")
        ? "专注学习后留一点休息空间"
        : "从轻松的小动作开始",
    ),
    make("减压", "肩颈轻柔舒展", "久坐间隙放松，不追求幅度", 8),
    make(
      "作息锻炼",
      tired || senior ? "舒缓散步与柔韧恢复" : "热身后轻量全身力量练习",
      tired
        ? "恢复偏低或疲劳较高，今天降低负担"
        : senior
          ? "选择低冲击活动"
          : "先热身5分钟，力量15分钟，有氧10分钟；组间休息60–90秒",
      tired || senior ? 15 : 30,
      { intensity: "low" },
    ),
    make(
      "作息锻炼",
      "固定睡前放松时间",
      "睡前30分钟减少刺激，按个人作息准备休息",
      15,
    ),
    make(
      "三餐饮食",
      "家常均衡三餐",
      senior
        ? "软烂易消化，少糖少盐，保留优质蛋白"
        : p.age < 18
          ? "支持发育，保障足量营养"
          : "根据体重估算，温和调整份量",
      0,
      {
        nutrition: n,
        meals: n
          ? mealPlan(n.calories, p.allergies, variant).map(
              (m) =>
                m.name +
                "（约" +
                m.calories +
                "kcal）：" +
                m.items.map((f) => f.name + f.grams + "g").join("、"),
            )
          : ["补充体重与身高后生成份量"],
        alternative:
          "鸡肉100g ≈ 北豆腐142.2g（约165kcal；按具体食品标签校核，过敏食材不选用）",
      },
    ),
    make(
      "兴趣探索",
      variant % 2 ? "写下窗外的三个细节" : "五分钟自然观察",
      "不以表现为目标，留意放松与投入感",
      5,
    ),
    make(
      "兴趣探索",
      "欣赏一段器乐 / 随手速写",
      "从器乐、创作中找到愿意继续的微尝试",
      10,
    ),
  ];
  return list.filter((a) => guard(a, p));
}
