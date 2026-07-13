const router = require("express").Router();
const authController = require("../controllers/authController");
const { authenticate } = require("../middleware/auth");

router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/forgot-password", authController.forgotPassword);
router.post("/bootstrap", authController.bootstrap);
router.get("/me", authenticate, authController.me);
router.get("/profile", authenticate, authController.profile);
router.post("/profile-change-requests", authenticate, authController.requestProfileChange);

module.exports = router;
