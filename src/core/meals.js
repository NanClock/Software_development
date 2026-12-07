export const foods = [
  { name: "米饭", kcal: 116, kind: "carb" },
  { name: "燕麦", kcal: 370, kind: "carb" },
  { name: "红薯", kcal: 86, kind: "carb" },
  { name: "鸡肉", kcal: 165, kind: "protein" },
  { name: "北豆腐", kcal: 116, kind: "protein" },
  { name: "鱼肉", kcal: 110, kind: "protein" },
  { name: "西兰花", kcal: 34, kind: "vegetable" },
  { name: "胡萝卜", kcal: 41, kind: "vegetable" },
];
const aliases = {
  豆: ["豆腐", "大豆"],
  鱼: ["鱼肉", "海鲜"],
  鸡: ["鸡肉"],
  麦: ["燕麦", "麸质"],
};
export function allowed(food, allergies = "") {
  const terms = allergies.split(/[、,，;；\s]+/).filter(Boolean);
  return !terms.some(
    (term) =>
      food.name.includes(term) ||
      term.includes(food.name) ||
      Object.entries(aliases).some(
        ([key, values]) =>
          food.name.includes(key) && values.some((v) => term.includes(v)),
      ),
  );
}
export function substitute(food, grams, allergies = "", offset = 0) {
  const candidates = foods.filter(
    (f) =>
      f.kind === food.kind && f.name !== food.name && allowed(f, allergies),
  );
  if (!candidates.length) return null;
  const next = candidates[offset % candidates.length];
  return {
    ...next,
    grams: Math.round(((food.kcal * grams) / next.kcal) * 10) / 10,
    energy: (food.kcal * grams) / 100,
  };
}
export function mealPlan(calories, allergies = "", variant = 0) {
  if (!Number.isFinite(calories) || calories <= 0) return [];
  return [0.3, 0.4, 0.3].map((fraction, i) => {
    const target = calories * fraction;
    return {
      name: ["早餐", "午餐", "晚餐"][i],
      calories: Math.round(target),
      items: ["carb", "protein", "vegetable"]
        .map((kind, j) => {
          const choices = foods.filter(
            (f) => f.kind === kind && allowed(f, allergies),
          );
          const f = choices[(variant + i) % choices.length];
          return f
            ? {
                ...f,
                grams: Math.round(
                  ((target * [0.55, 0.3, 0.15][j]) / f.kcal) * 100,
                ),
              }
            : null;
        })
        .filter(Boolean),
    };
  });
}
