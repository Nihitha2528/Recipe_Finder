(function () {
  const app = window.RecipeFinder;
  const grid = document.querySelector("#favorites-recipes");
  if (!grid || !app) return;
  const status = document.querySelector("#favorites-status");
  const empty = document.querySelector("#favorites-empty");
  const count = document.querySelector("#favorites-count");

  async function loadFavorites() {
    status.hidden = true;
    grid.innerHTML = '<div class="loading-card"><span class="spinner"></span> Opening your recipe box…</div>';
    try {
      if (!app.client) throw new Error("Supabase is not configured. Add your project URL and public anon key in frontend/js/config.js.");
      const { data } = await app.client.auth.getSession();
      if (!data.session) {
        window.location.href = `login.html?next=${encodeURIComponent("favorites.html")}`;
        return;
      }
      const { data: profile, error: profileError } = await app.client
        .from("profiles")
        .select("username, email")
        .eq("id", data.session.user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      document.querySelector("#profile-name").textContent =
        (profile && profile.username) || data.session.user.user_metadata.username || "Your profile";
      document.querySelector("#profile-email").textContent =
        (profile && profile.email) || data.session.user.email || "";
      const result = await app.request("/api/favorites");
      const recipes = result.recipes || [];
      app.favoriteIds = new Set(recipes.map((recipe) => recipe.id));
      count.textContent = `${recipes.length} saved ${recipes.length === 1 ? "recipe" : "recipes"}`;
      grid.innerHTML = recipes.map(app.recipeCard).join("");
      app.markBrokenImages(grid);
      grid.hidden = recipes.length === 0;
      empty.hidden = recipes.length > 0;
    } catch (error) {
      grid.innerHTML = "";
      status.hidden = false;
      status.classList.add("error");
      status.textContent = error.message;
      count.textContent = "";
    }
  }

  grid.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-favorite]");
    if (!button) return;
    event.stopPropagation();
    await app.toggleFavorite(button.dataset.favorite, button);
    if (!app.favoriteIds.has(button.dataset.favorite)) {
      const card = button.closest("[data-recipe-card]");
      if (card) card.remove();
      const remaining = grid.querySelectorAll("[data-recipe-card]").length;
      count.textContent = `${remaining} saved ${remaining === 1 ? "recipe" : "recipes"}`;
      if (!remaining) {
        grid.hidden = true;
        empty.hidden = false;
      }
    }
  });

  document.addEventListener("recipefinder:favorite-changed", (event) => {
    if (event.detail.isFavorite) {
      loadFavorites();
      return;
    }
    const card = grid.querySelector(`[data-recipe-card="${CSS.escape(event.detail.recipeId)}"]`);
    if (card) card.remove();
    const remaining = grid.querySelectorAll("[data-recipe-card]").length;
    count.textContent = `${remaining} saved ${remaining === 1 ? "recipe" : "recipes"}`;
    grid.hidden = remaining === 0;
    empty.hidden = remaining > 0;
  });

  loadFavorites();
})();
