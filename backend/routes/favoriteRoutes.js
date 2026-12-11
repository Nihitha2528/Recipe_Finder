const express = require("express");
const { addFavorite, listFavorites, removeFavorite } = require("../controllers/favoriteController");
const { requireUser } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(requireUser);
router.get("/", listFavorites);
router.post("/", addFavorite);
router.delete("/:recipeId", removeFavorite);

module.exports = router;
