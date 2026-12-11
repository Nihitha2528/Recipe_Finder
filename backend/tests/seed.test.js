const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { scoreRecipes } = require("../services/recommendationService");

const seedSql = fs.readFileSync(path.resolve(__dirname, "../../database/seed.sql"), "utf8");
const seedPayload = seedSql.match(/\$recipes\$([\s\S]*?)\$recipes\$/);
if (!seedPayload) throw new Error("Recipe seed JSON payload is missing.");
const recipes = JSON.parse(seedPayload[1]).map((recipe, index) => ({
  id: `seed-${index + 1}`,
  ...recipe
}));

test("seed includes at least 50 complete recipes in supported categories", () => {
  const validCategories = new Set([
    "Breakfast", "Lunch", "Dinner", "Snacks", "Desserts",
    "Vegetarian", "Non-Vegetarian", "Healthy Food"
  ]);
  assert.ok(recipes.length >= 50);
  assert.equal(new Set(recipes.map((recipe) => recipe.name)).size, recipes.length);
  for (const recipe of recipes) {
    assert.ok(validCategories.has(recipe.category), recipe.name);
    assert.ok(recipe.image_url.startsWith("https://"), recipe.name);
    assert.ok(recipe.ingredients.length > 0, recipe.name);
    assert.ok(recipe.instructions.length > 0, recipe.name);
  }
});

test("sample pantry recommendations calculate and sort actual seed matches", () => {
  const recommendations = scoreRecipes(recipes, ["tomato", "onion", "potato", "rice"]);
  assert.equal(recommendations[0].name, "Potato Rice");
  assert.equal(recommendations[0].matchPercentage, 100);
  assert.equal(recommendations[1].name, "Tomato Rice");
  assert.equal(recommendations[1].matchPercentage, 75);
  assert.deepEqual(recommendations[0].missingIngredients, []);
});
