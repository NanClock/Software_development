import { test } from "node:test";
import assert from "node:assert/strict";
import { foods, substitute, mealPlan } from "../src/core/meals.js";
test("meal portions follow target, substitutions preserve energy and honor allergens", () => {
  const chicken = foods.find((f) => f.name === "鸡肉");
  const swap = substitute(chicken, 100, "鱼肉");
  assert.equal(swap.name, "北豆腐");
  assert.ok(Math.abs((swap.grams * swap.kcal) / 100 - 165) < 0.1);
  const meals = mealPlan(2000, "鱼肉,北豆腐");
  assert.equal(meals.length, 3);
  assert.equal(
    meals.reduce((n, m) => n + m.calories, 0),
    2000,
  );
  assert.ok(
    meals.every((m) =>
      m.items.every((f) => !["鱼肉", "北豆腐"].includes(f.name)),
    ),
  );
});
