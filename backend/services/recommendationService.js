const MINIMUM_MATCH_PERCENT = 40;

function normalizeIngredient(value) {
  const name = typeof value === "string"
    ? value
    : value && (value.matchKey || value.name || value.ingredient);
  if (typeof name !== "string") return "";
  return name.normalize("NFKC")
    .trim()
    .toLocaleLowerCase("en")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((word) => {
      if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
      if (word.length > 4 && /(ches|shes|xes|zes|oes)$/.test(word)) return word.slice(0, -2);
      if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
      return word;
    })
    .join(" ");
}

function recipeIngredients(recipe) {
  if (!Array.isArray(recipe.ingredients)) return [];
  const seen = new Set();
  return recipe.ingredients.flatMap((ingredient) => {
    const display = typeof ingredient === "string"
      ? ingredient.trim()
      : ingredient && (ingredient.name || ingredient.ingredient);
    const normalized = normalizeIngredient(ingredient);
    if (!normalized || seen.has(normalized)) return [];
    seen.add(normalized);
    return [{ display: String(display || normalized), normalized }];
  });
}

function matchesAvailableIngredient(required, available) {
  if (required === available) return true;
  const requiredWords = required.split(" ");
  const availableWords = available.split(" ");
  return (availableWords.length === 1 && requiredWords.includes(available)) ||
    (requiredWords.length === 1 && availableWords.includes(required));
}

function scoreRecipes(recipes, selectedIngredients, minimumMatch = MINIMUM_MATCH_PERCENT) {
  const available = new Set((Array.isArray(selectedIngredients) ? selectedIngredients : [])
    .map(normalizeIngredient)
    .filter(Boolean));
  if (available.size === 0) return [];

  const seen = new Set();
  return recipes
    .filter((recipe) => recipe && recipe.id && !seen.has(recipe.id) && seen.add(recipe.id))
    .map((recipe) => {
      const required = recipeIngredients(recipe);
      const matching = required.filter((ingredient) =>
        [...available].some((availableIngredient) =>
          matchesAvailableIngredient(ingredient.normalized, availableIngredient)
        )
      );
      const missing = required.filter((ingredient) => !matching.includes(ingredient));
      const matchingIngredients = matching.map((ingredient) => ingredient.display);
      const missingIngredients = missing.map((ingredient) => ingredient.display);
      const matchPercentage = required.length
        ? Math.round((matchingIngredients.length / required.length) * 100)
        : 0;
      return { ...recipe, matchingIngredients, missingIngredients, matchPercentage };
    })
    .filter((recipe) => recipe.matchPercentage >= minimumMatch)
    .sort((left, right) =>
      right.matchPercentage - left.matchPercentage ||
      Number(right.popularity || 0) - Number(left.popularity || 0) ||
      String(left.name || "").localeCompare(String(right.name || ""))
    );
}

module.exports = { MINIMUM_MATCH_PERCENT, normalizeIngredient, scoreRecipes };
