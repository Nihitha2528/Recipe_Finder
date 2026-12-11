(function () {
  const app = window.RecipeFinder;
  const form = document.querySelector("#ingredient-form");
  if (!form || !app) return;

  const input = document.querySelector("#ingredient-input");
  const selectedContainer = document.querySelector("#selected-ingredients");
  const findButton = document.querySelector("#find-recipes");
  const status = document.querySelector("#recommendation-status");
  const results = document.querySelector("#recommendation-results");
  const grid = document.querySelector("#recommendation-grid");
  const selected = new Map();

  function setStatus(message, isError) {
    status.hidden = !message;
    status.textContent = message;
    status.classList.toggle("error", Boolean(isError));
  }

  function drawIngredients() {
    if (!selected.size) {
      selectedContainer.innerHTML = '<p class="selected-empty">Your ingredients will appear here.</p>';
      return;
    }
    selectedContainer.innerHTML = [...selected.values()].map((ingredient) =>
      `<span class="ingredient-tag">${app.escapeHtml(ingredient)}<button type="button" data-remove-ingredient="${app.escapeHtml(ingredient)}" aria-label="Remove ${app.escapeHtml(ingredient)}"><i class="fa-solid fa-xmark"></i></button></span>`
    ).join("");
  }

  function addIngredient(value) {
    const ingredient = String(value || "").trim().replace(/\s+/g, " ");
    if (!ingredient) return;
    const key = ingredient.toLocaleLowerCase("en");
    if (selected.has(key)) {
      input.value = "";
      return;
    }
    if (selected.size >= 20) {
      setStatus("You can add up to 20 ingredients at a time.", true);
      return;
    }
    selected.set(key, ingredient);
    input.value = "";
    setStatus("");
    drawIngredients();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    addIngredient(input.value);
    input.focus();
  });

  document.querySelectorAll("[data-ingredient]").forEach((button) => {
    button.addEventListener("click", () => addIngredient(button.dataset.ingredient));
  });

  selectedContainer.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-ingredient]");
    if (!button) return;
    selected.delete(button.dataset.removeIngredient.toLocaleLowerCase("en"));
    drawIngredients();
  });

  findButton.addEventListener("click", async () => {
    if (!selected.size) {
      setStatus("Add at least one ingredient first, then we’ll find a recipe for you.", true);
      input.focus();
      return;
    }
    findButton.disabled = true;
    findButton.innerHTML = '<span class="spinner"></span> Finding recipes…';
    setStatus("");
    results.hidden = true;
    grid.innerHTML = "";
    try {
      const response = await app.request("/api/recipes/recommend", {
        method: "POST",
        body: JSON.stringify({ ingredients: [...selected.values()] })
      });
      await app.loadFavoriteIds();
      if (!response.recipes.length) {
        setStatus("No recipes matched 40% or more of those ingredients. Add another ingredient or try a different combination.", false);
        return;
      }
      grid.innerHTML = response.recipes.slice(0, 6).map(app.recipeCard).join("");
      app.markBrokenImages(grid);
      results.hidden = false;
      document.querySelector("#recommendation-title").textContent = `${response.total} recipe${response.total === 1 ? "" : "s"} for your ingredients`;
      results.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      setStatus(error.message, true);
    } finally {
      findButton.disabled = false;
      findButton.innerHTML = 'Find My Recipes <i class="fa-solid fa-arrow-right"></i>';
    }
  });
})();
