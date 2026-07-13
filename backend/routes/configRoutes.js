const router = require("express").Router();
const configController = require("../controllers/configController");

router.get("/roles", configController.roles.list);
router.post("/roles", configController.roles.create);
router.put("/roles/:id", configController.roles.update);
router.delete("/roles/:id", configController.roles.remove);

router.get("/vendors", configController.vendors.list);
router.post("/vendors", configController.vendors.create);
router.put("/vendors/:id", configController.vendors.update);
router.delete("/vendors/:id", configController.vendors.remove);

router.get("/item-master", configController.items.list);
router.post("/item-master", configController.items.create);
router.put("/item-master/:id", configController.items.update);
router.delete("/item-master/:id", configController.items.remove);

router.get("/service-master", configController.services.list);
router.post("/service-master", configController.services.create);
router.put("/service-master/:id", configController.services.update);
router.delete("/service-master/:id", configController.services.remove);

router.get("/clients", configController.clients.list);
router.post("/clients", configController.clients.create);
router.put("/clients/:id", configController.clients.update);
router.delete("/clients/:id", configController.clients.remove);

router.get("/employees", configController.employees.list);
router.post("/employees", configController.employees.create);
router.put("/employees/:id", configController.employees.update);
router.delete("/employees/:id", configController.employees.remove);

module.exports = router;
