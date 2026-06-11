const express = require("express");
const router = express.Router();
const districtController = require("../controllers/district.controller");

router.post("/create", districtController.createDistrict);
router.get("/list", districtController.getDistricts);
router.put("/update/:id", districtController.updateDistrict);
router.delete("/delete/:id", districtController.deleteDistrict);

module.exports = router;
