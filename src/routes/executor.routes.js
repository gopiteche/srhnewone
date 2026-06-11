const express = require("express");
const router = express.Router();
const executorController = require("../controllers/executor.controller");

router.post("/create", executorController.createExecutor);
router.get("/list", executorController.getExecutors);
router.put("/update/:id", executorController.updateExecutor);
router.delete("/delete/:id", executorController.deleteExecutor);
router.get("/search", executorController.searchExecutors);

module.exports = router;
