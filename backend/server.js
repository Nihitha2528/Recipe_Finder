require("dotenv").config();

const path = require("node:path");
const cors = require("cors");
const express = require("express");
const { requireSupabase } = require("./config/supabase");
const recipeRoutes = require("./routes/recipeRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const favoriteRoutes = require("./routes/favoriteRoutes");

const app = express();
const port = Number(process.env.PORT) || 3000;
const allowedOrigins = (process.env.CLIENT_ORIGIN || "https://recipefinder-api-yars.onrender.com")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable("x-powered-by");
app.use(cors({
  origin(origin, callback) {
    const isLocalDevelopmentOrigin = origin && process.env.NODE_ENV !== "production" && (() => {
      try {
        return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(origin).hostname);
      } catch {
        return false;
      }
    })();
    if (!origin || isLocalDevelopmentOrigin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error("This origin is not allowed by the API CORS policy."));
  },
  allowedHeaders: ["Content-Type", "Authorization"],
  methods: ["GET", "POST", "DELETE", "OPTIONS"]
}));
app.use(express.json({ limit: "16kb" }));

app.get("/api/health", (_request, response) => {
  response.json({
    status: "ok",
    supabaseConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
  });
});
app.get("/api/health/supabase", async (_request, response) => {
  try {
    const { data, error } = await requireSupabase()
      .from("recipes")
      .select("id", { head: true, count: "exact" });

    if (error) {
      console.error("Supabase database error:", error);
      response.status(503).json({
        status: "unavailable",
        error: error.message || "Unknown database error",
        code: error.code || null,
        details: error.details || null,
        hint: error.hint || null
      });
      return;
    }

    response.json({ status: "connected" });
  } catch (error) {
    console.error("Supabase connection error:", error);

    response.status(503).json({
      status: "unavailable",
      error: error.message || String(error)
    });
  }
});
app.use("/api/recipes", recipeRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/favorites", favoriteRoutes);

if (process.env.NODE_ENV !== "production") {
  const frontendPath = path.resolve(__dirname, "..", "frontend");
  app.use(express.static(frontendPath));
  app.get("/", (_request, response) => response.sendFile(path.join(frontendPath, "index.html")));
}

app.use("/api", (_request, response) => {
  response.status(404).json({ error: "API endpoint not found." });
});

app.use((error, _request, response, _next) => {
  if (error.type === "entity.parse.failed") {
    response.status(400).json({ error: "Request body must contain valid JSON." });
    return;
  }
  if (error.type === "entity.too.large") {
    response.status(413).json({ error: "Request body is too large." });
    return;
  }
  if (error.message === "This origin is not allowed by the API CORS policy.") {
    response.status(403).json({ error: error.message });
    return;
  }
  console.error("API request failed:", error);
  response.status(error.statusCode || 500).json({
    error: error.expose ? error.message : "The server could not complete the request."
  });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`RecipeFinder API listening on port ${port}`);
});
