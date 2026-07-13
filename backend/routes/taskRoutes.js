const router = require("express").Router();
const taskController = require("../controllers/taskController");

router.post("/bulk-save", taskController.bulkSaveTasks);
router.get("/:project_id/history", taskController.getTaskHistoryByProject);
router.get("/:project_id", taskController.getTasksByProject);
router.delete("/:id", taskController.deleteTask);

module.exports = router;
