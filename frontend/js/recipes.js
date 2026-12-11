(function () {
  const app = window.RecipeFinder;
  if (!app) return;

  const browseGrid = document.querySelector("#browse-recipes");
  const popularGrid = document.querySelector("#popular-recipes");
  const browseForm = document.querySelector("#browse-search");
  const status = document.querySelector("#browse-status");
  const categorySelect = document.querySelector("#filter-category");
  const queryInput = document.querySelector("#recipe-search");
  const filters = {
    maxTime: document.querySelector("#filter-time"),
    difficulty: document.querySelector("#filter-difficulty"),
    vegetarian: document.querySelector("#filter-diet"),
    sort: document.querySelector("#filter-sort")
  };

  function showStatus(element, message, isError) {
    if (!element) return;
    element.hidden = !message;
    element.textContent = message;
    element.classList.toggle("error", Boolean(isError));
  }

  async function fetchCategories() {
    if (!categorySelect) return;
    try {
      const { categories } = await app.request("/api/categories");
      const chosen = new URLSearchParams(window.location.search).get("category") || "";
      categorySelect.innerHTML = '<option value="">All categories</option>' +
        categories.map((category) => `<option value="${app.escapeHtml(category.name)}">${app.escapeHtml(category.name)}</option>`).join("");
      categorySelect.value = chosen;
    } catch (error) {
      showStatus(status, error.message, true);
    }
  }

  async function fetchFavoriteIds() {
    try {
      await app.loadFavoriteIds();
    } catch {
      app.favoriteIds = new Set();
    }
  }

  async function loadPopular() {
    if (!popularGrid) return;
    try {
      const { recipes } = await app.request("/api/recipes?sort=popularity");
      await fetchFavoriteIds();
      popularGrid.innerHTML = recipes.slice(0, 3).map(app.recipeCard).join("");
      app.markBrokenImages(popularGrid);
    } catch (error) {
      popularGrid.innerHTML = `<p class="recommendation-status error">${app.escapeHtml(error.message)}</p>`;
    }
  }

  async function loadBrowse() {
    if (!browseGrid) return;
    const params = new URLSearchParams();
    const query = queryInput ? queryInput.value.trim() : "";
    if (query) params.set("q", query);
    if (categorySelect && categorySelect.value) params.set("category", categorySelect.value);
    if (filters.maxTime && filters.maxTime.value) params.set("maxTime", filters.maxTime.value);
    if (filters.difficulty && filters.difficulty.value) params.set("difficulty", filters.difficulty.value);
    if (filters.vegetarian && filters.vegetarian.value !== "") params.set("vegetarian", filters.vegetarian.value);
    if (filters.sort && filters.sort.value) params.set("sort", filters.sort.value);
    showStatus(status, "", false);
    browseGrid.setAttribute("aria-busy", "true");
    browseGrid.innerHTML = '<div class="loading-card"><span class="spinner"></span> Finding something delicious…</div>';
    try {
      const { recipes, total } = await app.request(`/api/recipes?${params}`);
      await fetchFavoriteIds();
      browseGrid.innerHTML = recipes.map(app.recipeCard).join("");
      app.markBrokenImages(browseGrid);
      const count = document.querySelector("#browse-count");
      const empty = document.querySelector("#browse-empty");
      if (count) count.textContent = `${total} ${total === 1 ? "recipe" : "recipes"} found`;
      if (empty) empty.hidden = total > 0;
      browseGrid.hidden = total === 0;
    } catch (error) {
      browseGrid.innerHTML = "";
      showStatus(status, error.message, true);
      const count = document.querySelector("#browse-count");
      if (count) count.textContent = "";
    } finally {
      browseGrid.removeAttribute("aria-busy");
    }
  }

  if (browseForm) {
    const params = new URLSearchParams(window.location.search);
    if (queryInput) queryInput.value = params.get("q") || "";
    const initialSort = params.get("sort");
    if (initialSort && filters.sort) filters.sort.value = initialSort;
    browseForm.addEventListener("submit", (event) => {
      event.preventDefault();
      loadBrowse();
    });
    [categorySelect, ...Object.values(filters)].filter(Boolean).forEach((filter) => {
      filter.addEventListener("change", loadBrowse);
    });
    document.querySelector("#reset-filters").addEventListener("click", () => {
      queryInput.value = "";
      categorySelect.value = "";
      filters.maxTime.value = "";
      filters.difficulty.value = "";
      filters.vegetarian.value = "";
      filters.sort.value = "popularity";
      loadBrowse();
    });
    fetchCategories().then(loadBrowse);
  }

  if (popularGrid) loadPopular();
  document.addEventListener("recipefinder:favorite-changed", () => {
    if (browseGrid) loadBrowse();
    if (popularGrid) loadPopular();
  });
})();
