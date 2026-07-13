const router = require("express").Router();
const projectController = require("../controllers/projectController");

router.get("/clients/options", projectController.getClientOptions);

router.get("/", projectController.getProjects);

router.post("/", projectController.createProject);

router.delete("/:id", projectController.deleteProject);

module.exports = router;
