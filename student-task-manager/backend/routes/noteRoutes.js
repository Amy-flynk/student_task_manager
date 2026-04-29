const express = require("express");
const noteController = require("../controllers/noteController");
const { authMiddleware } = require("../middleware/authMiddleware");

const router = express.Router({ mergeParams: true });

router.use(authMiddleware);

router.post("/", noteController.create);
router.get("/", noteController.list);
router.put("/:noteId", noteController.update);
router.delete("/:noteId", noteController.remove);

module.exports = router;
