const router = require("express").Router();
const userController = require("../controllers/userController");

router.get("/", userController.listUsers);
router.get("/profile-change-requests", userController.listProfileChangeRequests);
router.post("/profile-change-requests/:id/approve", userController.approveProfileChangeRequest);
router.post("/profile-change-requests/:id/reject", userController.rejectProfileChangeRequest);
router.get("/:id", userController.getUser);
router.patch("/:id", userController.updateUser);
router.post("/:id/activate", userController.activateUser);
router.post("/:id/suspend", userController.suspendUser);
router.post("/:id/disable", userController.disableUser);
router.post("/:id/reset-password", userController.resetPassword);

module.exports = router;
