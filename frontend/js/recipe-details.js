(function () {
  const app = window.RecipeFinder;
  const container = document.querySelector("#recipe-detail");
  if (!container || !app) return;
  const status = document.querySelector("#details-status");
  const recipeId = new URLSearchParams(window.location.search).get("id");
  document.addEventListener("recipefinder:favorite-changed", (event) => {
    if (event.detail.recipeId !== recipeId) return;
    const button = document.querySelector("#detail-favorite");
    if (!button) return;
    const saved = event.detail.isFavorite;
    button.innerHTML = `<i class="${saved ? "fa-solid" : "fa-regular"} fa-heart"></i> ${saved ? "Saved" : "Add to Favorites"}`;
  });

  function showError(message) {
    status.hidden = false;
    status.classList.add("error");
    status.textContent = message;
    container.innerHTML = "";
  }

  function renderRecipe(recipe) {
    const imageUrl = app.safeImageUrl(recipe.image_url);
    const ingredients = app.ingredientNames(recipe.ingredients);
    const instructions = Array.isArray(recipe.instructions) ? recipe.instructions : [];
    const totalTime = Number(recipe.preparation_time || 0) + Number(recipe.cooking_time || 0);
    document.title = `${recipe.name} — RecipeFinder`;
    container.innerHTML = `<div class="detail-hero">${imageUrl ? `<img src="${app.escapeHtml(imageUrl)}" alt="${app.escapeHtml(recipe.name)}">` : ""}<div class="detail-hero-label"><p class="recipe-category">${app.escapeHtml(recipe.category)} · ${recipe.is_vegetarian ? "Vegetarian" : "Non-vegetarian"}</p><h1>${app.escapeHtml(recipe.name)}</h1></div></div>
      <div class="detail-content">
        <div class="detail-summary"><p>${app.escapeHtml(recipe.description)}</p><div class="detail-actions"><button class="button button-outline" id="detail-favorite" type="button" data-favorite="${app.escapeHtml(recipe.id)}" aria-pressed="${app.favoriteIds.has(recipe.id)}"><i class="${app.favoriteIds.has(recipe.id) ? "fa-solid" : "fa-regular"} fa-heart"></i> ${app.favoriteIds.has(recipe.id) ? "Saved" : "Add to Favorites"}</button><button class="button button-outline" id="print-recipe" type="button"><i class="fa-solid fa-print"></i> Print recipe</button></div></div>
        <div class="detail-stats">
          <div class="detail-stat"><i class="fa-regular fa-clock"></i><div><span>Prep time</span><strong>${Number(recipe.preparation_time || 0)} min</strong></div></div>
          <div class="detail-stat"><i class="fa-solid fa-fire-burner"></i><div><span>Cook time</span><strong>${Number(recipe.cooking_time || 0)} min</strong></div></div>
          <div class="detail-stat"><i class="fa-solid fa-hourglass-half"></i><div><span>Total time</span><strong>${totalTime} min</strong></div></div>
          <div class="detail-stat"><i class="fa-solid fa-users"></i><div><span>Servings</span><strong>${app.escapeHtml(recipe.servings)}</strong></div></div>
        </div>
        <div class="detail-columns">
          <section><h2>Ingredients</h2><ul class="ingredient-list">${ingredients.map((ingredient, index) => {
            const item = Array.isArray(recipe.ingredients) ? recipe.ingredients[index] : null;
            const amount = item && typeof item === "object" ? item.amount : "";
            return `<li><span>${app.escapeHtml(ingredient)}</span><span>${app.escapeHtml(amount || "")}</span></li>`;
          }).join("")}</ul>
          ${recipe.calories ? `<div class="nutrition-panel"><h3>Nutrition</h3><p>About ${app.escapeHtml(recipe.calories)} calories per serving</p></div>` : ""}
          </section>
          <section><h2>How to make it</h2><ol class="instruction-list">${instructions.map((step) => `<li>${app.escapeHtml(step)}</li>`).join("")}</ol></section>
        </div>
      </div>`;
    const image = container.querySelector(".detail-hero img");
    if (image) image.addEventListener("error", () => image.remove(), { once: true });
    document.querySelector("#print-recipe").addEventListener("click", () => window.print());
  }

  async function initialize() {
    if (!recipeId) {
      showError("No recipe was selected. Go back to the recipes list and choose one.");
      return;
    }
    try {
      await app.loadFavoriteIds();
      const { recipe } = await app.request(`/api/recipes/${encodeURIComponent(recipeId)}`);
      renderRecipe(recipe);
    } catch (error) {
      showError(error.message);
    }
  }

  initialize();
})();
