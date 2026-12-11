const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeIngredient, scoreRecipes } = require("../services/recommendationService");

test("normalizes ingredient names and ingredient objects", () => {
  assert.equal(normalizeIngredient("  TOMATO  "), "tomato");
  assert.equal(normalizeIngredient({ name: "Bell   Pepper" }), "bell pepper");
});

test("scores matches, reports missing ingredients, deduplicates, and sorts", () => {
  const recipes = [
    { id: "partial", name: "Partial", ingredients: ["Tomato", "Rice", "Onion"] },
    { id: "exact", name: "Exact", ingredients: ["rice", "Tomato"] },
    { id: "partial", name: "Duplicate", ingredients: ["Tomato"] },
    { id: "unmatched", name: "Unmatched", ingredients: ["Milk", "Egg"] }
  ];

  const results = scoreRecipes(recipes, ["tomato", "rice"]);
  assert.deepEqual(results.map((recipe) => recipe.id), ["exact", "partial"]);
  assert.equal(results[0].matchPercentage, 100);
  assert.deepEqual(results[0].matchingIngredients, ["rice", "Tomato"]);
  assert.deepEqual(results[1].missingIngredients, ["Onion"]);
  assert.equal(results[1].matchPercentage, 67);
});

test("matches singular names with plural and compound recipe ingredients", () => {
  const recipes = [{
    id: "rice",
    ingredients: [{ name: "basmati rice", amount: "1 cup" }, "cherry tomatoes", "red onions", "olive oil"]
  }];
  const [result] = scoreRecipes(recipes, ["rice", "tomato", "onion"]);
  assert.equal(result.matchPercentage, 75);
  assert.deepEqual(result.matchingIngredients, ["basmati rice", "cherry tomatoes", "red onions"]);
  assert.deepEqual(result.missingIngredients, ["olive oil"]);
});

test("returns no recommendations for empty ingredients or matches below 40 percent", () => {
  assert.deepEqual(scoreRecipes([{ id: "a", ingredients: ["tomato"] }], []), []);
  assert.deepEqual(scoreRecipes([{ id: "a", ingredients: ["tomato", "rice", "onion"] }], ["tomato"]), []);
});
