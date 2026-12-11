const { requireSupabase } = require("../config/supabase");

function throwDatabaseError(error) {
  if (error) {
    const failure = new Error(error.message || "Could not update favorites.");
    failure.statusCode = 502;
    failure.expose = true;
    throw failure;
  }
}

async function listFavorites(request, response, next) {
  try {
    const { data, error } = await requireSupabase()
      .from("favorites")
      .select("created_at, recipe:recipes(*)")
      .eq("user_id", request.user.id)
      .order("created_at", { ascending: false });
    throwDatabaseError(error);
    response.json({ recipes: (data || []).map((favorite) => favorite.recipe).filter(Boolean) });
  } catch (error) {
    next(error);
  }
}

async function addFavorite(request, response, next) {
  const recipeId = request.body && request.body.recipeId;
  if (typeof recipeId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(recipeId)) {
    response.status(400).json({ error: "Provide a valid recipe ID." });
    return;
  }

  try {
    const client = requireSupabase();
    const { data: recipe, error: recipeError } = await client
      .from("recipes")
      .select("id")
      .eq("id", recipeId)
      .maybeSingle();
    throwDatabaseError(recipeError);
    if (!recipe) {
      response.status(404).json({ error: "Recipe not found." });
      return;
    }
    const { error } = await client.from("favorites").upsert(
      { user_id: request.user.id, recipe_id: recipeId },
      { onConflict: "user_id,recipe_id", ignoreDuplicates: true }
    );
    throwDatabaseError(error);
    response.status(201).json({ message: "Recipe saved to favorites." });
  } catch (error) {
    next(error);
  }
}

async function removeFavorite(request, response, next) {
  const recipeId = request.params.recipeId;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(recipeId)) {
    response.status(400).json({ error: "Provide a valid recipe ID." });
    return;
  }
  try {
    const { error } = await requireSupabase()
      .from("favorites")
      .delete()
      .eq("user_id", request.user.id)
      .eq("recipe_id", recipeId);
    throwDatabaseError(error);
    response.status(200).json({ message: "Recipe removed from favorites." });
  } catch (error) {
    next(error);
  }
}

module.exports = { addFavorite, listFavorites, removeFavorite };
