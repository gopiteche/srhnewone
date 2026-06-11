const express = require("express");
const router = express.Router();
const referralController = require("../controllers/referral.controller");

router.post("/create", referralController.createReferral);
router.get("/list", referralController.getReferrals);
router.get("/doctor/:doctorId", referralController.getDoctorReferrals);
router.put("/update/:id", referralController.updateReferral);
router.delete("/delete/:id", referralController.deleteReferral);
router.get("/search", referralController.searchReferrals);
router.get("/export", referralController.exportReferrals);

module.exports = router;
