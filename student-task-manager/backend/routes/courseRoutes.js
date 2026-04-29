const express = require("express");
const courseController = require("../controllers/courseController");
const { authMiddleware } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authMiddleware);

router.post("/", courseController.create);
router.get("/", courseController.list);
router.get("/:id", courseController.getOne);
router.put("/:id", courseController.update);
router.delete("/:id", courseController.remove);

module.exports = router;
