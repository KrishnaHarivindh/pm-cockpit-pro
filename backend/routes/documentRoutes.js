const router = require("express").Router();
const documentController = require("../controllers/documentController");
const { documentUpload } = require("../middleware/upload");

router.get("/:id/download", documentController.downloadDocument);
router.get("/:project_id", documentController.getDocumentsByProject);
router.post("/", documentUpload.single("file"), documentController.createDocument);
router.delete("/:id", documentController.deleteDocument);

module.exports = router;
