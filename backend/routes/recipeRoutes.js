const express = require("express");
const { getRecipe, listRecipes, recommendRecipes, searchRecipes } = require("../controllers/recipeController");

const router = express.Router();
router.get("/", listRecipes);
router.get("/search", searchRecipes);
router.post("/recommend", recommendRecipes);
router.get("/category/:category", listRecipes);
router.get("/:id", getRecipe);

module.exports = router;
