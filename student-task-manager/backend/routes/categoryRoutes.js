const express = require("express");
const categoryController = require("../controllers/categoryController");
const { authMiddleware } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authMiddleware);

router.get("/", categoryController.list);

module.exports = router;
