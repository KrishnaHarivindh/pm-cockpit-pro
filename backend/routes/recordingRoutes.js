const router = require("express").Router();
const recordingController = require("../controllers/recordingController");
const { recordingUpload } = require("../middleware/upload");

router.get("/:id/download", recordingController.downloadRecording);
router.get("/:project_id", recordingController.getRecordingsByProject);
router.post("/", recordingUpload.single("file"), recordingController.createRecording);
router.delete("/:id", recordingController.deleteRecording);

module.exports = router;
