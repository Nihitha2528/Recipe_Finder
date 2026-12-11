const { requireSupabase } = require("../config/supabase");

async function listCategories(_request, response, next) {
  try {
    const { data, error } = await requireSupabase()
      .from("categories")
      .select("*")
      .order("name");
    if (error) {
      const failure = new Error(error.message || "Could not load recipe categories.");
      failure.statusCode = 502;
      failure.expose = true;
      throw failure;
    }
    response.json({ categories: data || [] });
  } catch (error) {
    next(error);
  }
}

module.exports = { listCategories };
