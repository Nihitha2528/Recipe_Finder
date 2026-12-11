(function () {
  const config = window.RECIPEFINDER_CONFIG || {};
  const apiBaseUrl = String(config.apiBaseUrl || "").replace(/\/+$/, "");
  const hasSupabaseConfig = Boolean(config.supabaseUrl && config.supabaseAnonKey);
  const client = hasSupabaseConfig && window.supabase
    ? window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey)
    : null;

  const app = window.RecipeFinder = window.RecipeFinder || {};
  app.client = client;
  app.favoriteIds = new Set();
  app.configured = hasSupabaseConfig && Boolean(client);

  app.escapeHtml = function (value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[character]);
  };

  app.ingredientNames = function (ingredients) {
    return Array.isArray(ingredients) ? ingredients.map((item) => {
      if (typeof item === "string") return item;
      return item && (item.name || item.ingredient) ? String(item.name || item.ingredient) : "";
    }).filter(Boolean) : [];
  };

  app.requireClient = function () {
    if (!client) {
      throw new Error("Supabase is not configured yet. Add your project URL and public anon key in frontend/js/config.js.");
    }
    return client;
  };

  app.request = async function (path, options) {
    const requestOptions = options || {};
    const headers = new Headers(requestOptions.headers || {});
    if (requestOptions.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    if (client) {
      const { data } = await client.auth.getSession();
      if (data.session && data.session.access_token) {
        headers.set("Authorization", `Bearer ${data.session.access_token}`);
      }
    }

    let response;
    try {
      response = await fetch(`${apiBaseUrl}${path}`, { ...requestOptions, headers });
    } catch (error) {
      throw new Error(`Could not reach the RecipeFinder API. Check the API URL and server. ${error.message}`);
    }
    const contentType = response.headers.get("content-type") || "";
    const body = contentType.includes("application/json") ? await response.json() : {};
    if (!response.ok) {
      throw new Error(body.error || `The API returned ${response.status}.`);
    }
    return body;
  };

  app.safeImageUrl = function (value) {
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:" ? parsed.href : "";
    } catch {
      return "";
    }
  };

  app.recipeCard = function (recipe) {
    const name = app.escapeHtml(recipe.name || "Untitled recipe");
    const imageUrl = app.safeImageUrl(recipe.image_url);
    const id = encodeURIComponent(recipe.id);
    const totalTime = Number(recipe.preparation_time || 0) + Number(recipe.cooking_time || 0);
    const isFavorite = app.favoriteIds.has(recipe.id);
    const match = Number.isFinite(recipe.matchPercentage) ? recipe.matchPercentage : null;
    const matches = (recipe.matchingIngredients || []).map(app.escapeHtml);
    const missing = (recipe.missingIngredients || []).map(app.escapeHtml);
    const matchDetails = match === null ? "" : `<div class="match-details"><strong>${match}% ingredient match</strong>${matches.length ? `<br>Have: ${matches.join(", ")}` : ""}${missing.length ? `<br>Still need: ${missing.join(", ")}` : ""}<div class="match-meter" aria-label="${match}% match"><span style="width:${Math.max(0, Math.min(100, match))}%"></span></div></div>`;

    return `<article class="recipe-card" data-recipe-card="${app.escapeHtml(recipe.id)}">
      <div class="recipe-image-wrap">
        ${imageUrl ? `<img class="recipe-image" src="${app.escapeHtml(imageUrl)}" alt="${name}" loading="lazy">` : `<div class="recipe-image-fallback" aria-hidden="true"><i class="fa-solid fa-utensils"></i></div>`}
        <span class="recipe-badge">${app.escapeHtml(recipe.category)}</span>
        <button class="favorite-button${isFavorite ? " is-favorite" : ""}" type="button" data-favorite="${app.escapeHtml(recipe.id)}" aria-label="${isFavorite ? "Remove from" : "Add to"} favorites" aria-pressed="${isFavorite}"><i class="${isFavorite ? "fa-solid" : "fa-regular"} fa-heart"></i></button>
      </div>
      <div class="recipe-card-body">
        <p class="recipe-category">${app.escapeHtml(recipe.category)} · ${recipe.is_vegetarian ? "Vegetarian" : "Non-vegetarian"}</p>
        <h3 class="recipe-title">${name}</h3>
        <p class="recipe-description">${app.escapeHtml(recipe.description)}</p>
        ${matchDetails}
        <div class="recipe-meta">
          <span><i class="fa-regular fa-clock"></i> ${totalTime} min</span>
          <span><i class="fa-solid fa-fire-burner"></i> ${app.escapeHtml(recipe.difficulty)}</span>
          <span><i class="fa-solid fa-users"></i> ${app.escapeHtml(recipe.servings)} servings</span>
        </div>
        <div class="recipe-card-actions"><a class="text-link" href="recipe-details.html?id=${id}">View recipe <i class="fa-solid fa-arrow-right"></i></a>${recipe.popularity ? `<span class="recipe-popularity"><i class="fa-solid fa-star"></i> ${app.escapeHtml(recipe.popularity)}</span>` : ""}</div>
      </div>
    </article>`;
  };

  app.markBrokenImages = function (container) {
    container.querySelectorAll(".recipe-image").forEach((image) => {
      image.addEventListener("error", () => {
        const fallback = document.createElement("div");
        fallback.className = "recipe-image-fallback";
        fallback.setAttribute("aria-hidden", "true");
        fallback.innerHTML = '<i class="fa-solid fa-utensils"></i>';
        image.replaceWith(fallback);
      }, { once: true });
    });
  };

  app.loadFavoriteIds = async function () {
    if (!client) {
      app.favoriteIds = new Set();
      return app.favoriteIds;
    }
    const { data } = await client.auth.getSession();
    if (!data.session) {
      app.favoriteIds = new Set();
      return app.favoriteIds;
    }
    const result = await app.request("/api/favorites");
    app.favoriteIds = new Set((result.recipes || []).map((recipe) => recipe.id));
    return app.favoriteIds;
  };

  app.toggleFavorite = async function (recipeId, button) {
    const currentPage = `${window.location.pathname.split("/").pop() || "index.html"}${window.location.search}`;
    if (!client) {
      window.location.href = `login.html?next=${encodeURIComponent(currentPage)}`;
      return;
    }
    const { data } = await client.auth.getSession();
    if (!data.session) {
      window.location.href = `login.html?next=${encodeURIComponent(currentPage)}`;
      return;
    }

    const wasFavorite = app.favoriteIds.has(recipeId);
    if (button) button.disabled = true;
    try {
      if (wasFavorite) {
        await app.request(`/api/favorites/${encodeURIComponent(recipeId)}`, { method: "DELETE" });
        app.favoriteIds.delete(recipeId);
      } else {
        await app.request("/api/favorites", {
          method: "POST",
          body: JSON.stringify({ recipeId })
        });
        app.favoriteIds.add(recipeId);
      }
      if (button) {
        button.classList.toggle("is-favorite", !wasFavorite);
        button.setAttribute("aria-pressed", String(!wasFavorite));
        button.setAttribute("aria-label", `${wasFavorite ? "Add to" : "Remove from"} favorites`);
        button.innerHTML = `<i class="${wasFavorite ? "fa-regular" : "fa-solid"} fa-heart"></i>`;
      }
      document.dispatchEvent(new CustomEvent("recipefinder:favorite-changed", {
        detail: { recipeId, isFavorite: !wasFavorite }
      }));
    } catch (error) {
      const status = document.querySelector("[data-global-status]");
      if (status) {
        status.hidden = false;
        status.textContent = error.message;
        status.classList.add("error");
      } else {
        window.alert(error.message);
      }
    } finally {
      if (button) button.disabled = false;
    }
  };
})();
