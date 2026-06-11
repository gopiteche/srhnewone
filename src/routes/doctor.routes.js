const express = require("express");
const router = express.Router();
const doctorController = require("../controllers/doctor.controller");
const multer = require("multer");

const upload = multer({ dest: "uploads/" });


router.post("/create", doctorController.createDoctor);
router.get("/list", doctorController.getDoctors);
router.put("/update/:id", doctorController.updateDoctor);
router.delete("/delete/:id", doctorController.deleteDoctor);
router.get("/search", doctorController.searchDoctors);
router.post("/login", doctorController.doctorLogin);
router.get("/export", doctorController.exportDoctors);
router.post(
  "/import",
  upload.single("file"),
  doctorController.importDoctors
);

router.get("/status-count/:doctorId",  doctorController.getDoctorStatusCounts);
router.get(
  "/referrals/:doctorId",
  doctorController.getDoctorReferrals
);

module.exports = router;
