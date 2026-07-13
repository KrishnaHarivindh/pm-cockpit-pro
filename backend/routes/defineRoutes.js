const router = require("express").Router();
const defineController = require("../controllers/defineController");

router.get("/:project_id", defineController.getProjectDefinition);
router.put("/:project_id/overview", defineController.saveProjectOverview);

router.post("/:project_id/scope", defineController.createScopeItem);
router.put("/scope/:id", defineController.updateScopeItem);
router.delete("/scope/:id", defineController.deleteScopeItem);

router.post("/:project_id/milestones", defineController.createMilestone);
router.put("/milestones/:id", defineController.updateMilestone);
router.delete("/milestones/:id", defineController.deleteMilestone);

router.post("/:project_id/risks", defineController.createRisk);
router.put("/risks/:id", defineController.updateRisk);
router.delete("/risks/:id", defineController.deleteRisk);

router.post("/:project_id/stakeholders", defineController.createStakeholder);
router.put("/stakeholders/:id", defineController.updateStakeholder);
router.delete("/stakeholders/:id", defineController.deleteStakeholder);

router.post("/:project_id/bom", defineController.createBomItem);
router.put("/bom/:id", defineController.updateBomItem);
router.delete("/bom/:id", defineController.deleteBomItem);

module.exports = router;
