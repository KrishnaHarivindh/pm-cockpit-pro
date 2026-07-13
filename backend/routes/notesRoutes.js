const router = require("express").Router();
const notesController = require("../controllers/notesController");

router.get("/:project_id", notesController.getNotesByProject);
router.post("/", notesController.createNote);
router.put("/:id", notesController.updateNote);
router.delete("/:id", notesController.deleteNote);

module.exports = router;
