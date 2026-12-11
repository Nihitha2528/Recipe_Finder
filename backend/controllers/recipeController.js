const { requireSupabase } = require("../config/supabase");
const { scoreRecipes } = require("../services/recommendationService");

function failIfSupabaseError(error) {
  if (error) {
    const failure = new Error(error.message || "Database query failed.");
    failure.statusCode = 502;
    failure.expose = true;
    throw failure;
  }
}

async function allRecipes() {
  const { data, error } = await requireSupabase()
    .from("recipes")
    .select("*")
    .order("popularity", { ascending: false });
  failIfSupabaseError(error);
  return data || [];
}

async function listRecipes(request, response, next) {
  try {
    const rawQuery = request.query.q;
    const rawMaxTime = request.query.maxTime;
    const rawSort = request.query.sort;
    const vegetarian = request.query.vegetarian;
    if (rawQuery !== undefined && (typeof rawQuery !== "string" || rawQuery.trim().length > 120)) {
      response.status(400).json({ error: "Search text must be 120 characters or fewer." });
      return;
    }
    if (rawMaxTime !== undefined && (!/^\d+$/.test(String(rawMaxTime)) || Number(rawMaxTime) < 1)) {
      response.status(400).json({ error: "Maximum cooking time must be a positive number of minutes." });
      return;
    }
    if (rawSort !== undefined && !["popularity", "name", "match"].includes(rawSort)) {
      response.status(400).json({ error: "Sort must be popularity, name, or match." });
      return;
    }
    if (vegetarian !== undefined && vegetarian !== "true" && vegetarian !== "false") {
      response.status(400).json({ error: "The vegetarian filter must be true or false." });
      return;
    }

    const query = String(rawQuery || "").trim().toLocaleLowerCase("en");
    const category = String(request.params.category || request.query.category || "").trim().toLocaleLowerCase("en");
    const difficulty = String(request.query.difficulty || "").trim().toLocaleLowerCase("en");
    const maxTime = rawMaxTime === undefined ? null : Number(rawMaxTime);
    const sort = String(rawSort || "popularity");
    const matchIngredients = sort === "match"
      ? query.split(",").map((part) => part.trim()).filter(Boolean)
      : [];
    if (difficulty && !["easy", "medium", "hard"].includes(difficulty)) {
      response.status(400).json({ error: "Difficulty must be Easy, Medium, or Hard." });
      return;
    }
    const recipes = await allRecipes();

    let results = recipes.filter((recipe) => {
      const ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
      const searchable = [
        recipe.name,
        recipe.description,
        recipe.category,
        ...ingredients.map((item) => typeof item === "string" ? item : item.name)
      ].filter(Boolean).join(" ").toLocaleLowerCase("en");
      const totalTime = Number(recipe.preparation_time || 0) + Number(recipe.cooking_time || 0);
      const matchesSearch = !query || (sort === "match"
        ? matchIngredients.some((ingredient) => searchable.includes(ingredient.toLocaleLowerCase("en")))
        : searchable.includes(query));
      return matchesSearch &&
        (!category || String(recipe.category).toLocaleLowerCase("en") === category) &&
        (!difficulty || String(recipe.difficulty).toLocaleLowerCase("en") === difficulty) &&
        (maxTime === null || totalTime <= maxTime) &&
        (vegetarian === undefined || recipe.is_vegetarian === (vegetarian === "true"));
    });

    if (sort === "match" && matchIngredients.length) {
      results = scoreRecipes(results, matchIngredients, 0);
    } else if (sort === "name") {
      results.sort((left, right) => left.name.localeCompare(right.name));
    } else {
      results.sort((left, right) => Number(right.popularity || 0) - Number(left.popularity || 0));
    }
    response.json({ recipes: results, total: results.length });
  } catch (error) {
    next(error);
  }
}

async function getRecipe(request, response, next) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(request.params.id)) {
    response.status(400).json({ error: "Provide a valid recipe ID." });
    return;
  }
  try {
    const { data, error } = await requireSupabase()
      .from("recipes")
      .select("*")
      .eq("id", request.params.id)
      .maybeSingle();
    failIfSupabaseError(error);
    if (!data) {
      response.status(404).json({ error: "Recipe not found." });
      return;
    }
    response.json({ recipe: data });
  } catch (error) {
    next(error);
  }
}

async function searchRecipes(request, response, next) {
  if (!String(request.query.q || "").trim()) {
    response.status(400).json({ error: "Enter a recipe name or ingredient to search." });
    return;
  }
  return listRecipes(request, response, next);
}

async function recommendRecipes(request, response, next) {
  const ingredients = request.body && request.body.ingredients;
  if (!Array.isArray(ingredients) || ingredients.length === 0) {
    response.status(400).json({ error: "Add at least one ingredient to find matching recipes." });
    return;
  }
  if (ingredients.length > 50 || ingredients.some((item) => typeof item !== "string" || item.trim().length > 60)) {
    response.status(400).json({ error: "Provide up to 50 ingredient names, each 60 characters or fewer." });
    return;
  }
  const cleanIngredients = ingredients.map((item) => item.trim()).filter(Boolean);
  if (cleanIngredients.length === 0) {
    response.status(400).json({ error: "Add at least one non-empty ingredient to find matching recipes." });
    return;
  }

  try {
    const recipes = await allRecipes();
    const recommendations = scoreRecipes(recipes, cleanIngredients);
    response.json({ recipes: recommendations, total: recommendations.length });
  } catch (error) {
    next(error);
  }
}

module.exports = { getRecipe, listRecipes, recommendRecipes, searchRecipes };
