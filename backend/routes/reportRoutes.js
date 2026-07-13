const router = require("express").Router();
const reportController = require("../controllers/reportController");

router.get("/dashboard", reportController.getDashboardSummary);
router.get("/risks", reportController.getRiskRegistry);

module.exports = router;
