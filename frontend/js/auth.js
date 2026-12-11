(function () {
  const app = window.RecipeFinder;
  const loginForm = document.querySelector("#login-form");
  const signupForm = document.querySelector("#signup-form");
  const form = loginForm || signupForm;
  if (!form || !app) return;

  const message = document.querySelector("#auth-message");
  const submitButton = form.querySelector('button[type="submit"]');

  function setMessage(text, isError) {
    message.textContent = text;
    message.classList.toggle("error", Boolean(isError));
  }

  function nextPage() {
    const next = new URLSearchParams(window.location.search).get("next");
    if (next && /^[a-z0-9/_?=&%-]+\.html(?:[?#].*)?$/i.test(next) && !next.startsWith("//")) {
      return next;
    }
    return "index.html";
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    submitButton.disabled = true;
    setMessage("");
    try {
      const client = app.requireClient();
      const values = new FormData(form);
      const email = String(values.get("email") || "").trim();
      const password = String(values.get("password") || "");
      if (loginForm) {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        window.location.href = nextPage();
        return;
      }
      const username = String(values.get("username") || "").trim();
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          data: { username },
          emailRedirectTo: `${window.location.origin}/login.html`
        }
      });
      if (error) throw error;
      if (data.session) {
        window.location.href = nextPage();
      } else {
        setMessage("Account created. Check your email to confirm your address, then log in.");
      }
    } catch (error) {
      setMessage(error.message || "Authentication failed. Please try again.", true);
    } finally {
      submitButton.disabled = false;
    }
  });

  if (app.client) {
    app.client.auth.getSession().then(({ data }) => {
      if (data.session && window.location.pathname.endsWith("login.html")) {
        window.location.replace(nextPage());
      }
    });
  }
})();
