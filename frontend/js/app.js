(function () {
  const app = window.RecipeFinder;
  const menuButton = document.querySelector(".mobile-menu-button");
  const navigation = document.querySelector(".main-nav");
  const authLink = document.querySelector("[data-auth-link]");
  const globalStatus = document.createElement("div");
  globalStatus.className = "global-status";
  globalStatus.dataset.globalStatus = "";
  globalStatus.setAttribute("role", "status");
  globalStatus.setAttribute("aria-live", "polite");
  globalStatus.hidden = true;
  document.body.append(globalStatus);

  if (menuButton && navigation) {
    menuButton.addEventListener("click", () => {
      const isOpen = navigation.classList.toggle("is-open");
      menuButton.setAttribute("aria-expanded", String(isOpen));
      menuButton.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
      menuButton.innerHTML = `<i class="fa-solid ${isOpen ? "fa-xmark" : "fa-bars"}"></i>`;
    });
  }

  document.querySelectorAll("[data-current-year]").forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });

  if (!app || !app.client) return;

  function updateAuthLink(session) {
    if (!authLink) return;
    if (session) {
      authLink.href = "#";
      authLink.innerHTML = 'Sign out <i class="fa-solid fa-arrow-right-from-bracket"></i>';
      authLink.setAttribute("data-logout", "");
      authLink.setAttribute("aria-label", "Sign out of your account");
    } else {
      authLink.href = "login.html";
      authLink.innerHTML = 'Login / Signup <i class="fa-solid fa-arrow-right"></i>';
      authLink.removeAttribute("data-logout");
      authLink.removeAttribute("aria-label");
    }
  }

  authLink?.addEventListener("click", async (event) => {
    if (!authLink.hasAttribute("data-logout")) return;
    event.preventDefault();
    const { error } = await app.client.auth.signOut();
    if (error) {
      globalStatus.hidden = false;
      globalStatus.classList.add("error");
      globalStatus.textContent = error.message;
    } else if (window.location.pathname.endsWith("favorites.html")) {
      window.location.href = "index.html";
    }
  });

  document.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-favorite]");
    if (!button || button.disabled) return;
    const recipeId = button.dataset.favorite;
    await app.toggleFavorite(recipeId, button);
    if (window.location.pathname.endsWith("recipe-details.html")) {
      const saved = app.favoriteIds.has(recipeId);
      button.innerHTML = `<i class="${saved ? "fa-solid" : "fa-regular"} fa-heart"></i> ${saved ? "Saved" : "Add to Favorites"}`;
    }
  });

  app.client.auth.getSession().then(({ data }) => updateAuthLink(data.session));
  app.client.auth.onAuthStateChange((_event, session) => updateAuthLink(session));
})();
