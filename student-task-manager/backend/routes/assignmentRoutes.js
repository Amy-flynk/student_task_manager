const express = require("express");
const assignmentController = require("../controllers/assignmentController");
const { authMiddleware } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authMiddleware);

router.post("/", assignmentController.create);
router.get("/", assignmentController.list);
router.get("/:id", assignmentController.getOne);
router.put("/:id", assignmentController.update);
router.delete("/:id", assignmentController.remove);

module.exports = router;
