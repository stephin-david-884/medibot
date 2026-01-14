const express = require("express");
const router = express.Router();
const {isAuthenticated} = require("../middleware/authMiddleware");
const patientController = require("../controllers/patientController");
const doctorController = require("../controllers/doctorController");
const adminController = require("../controllers/adminController");
const authController = require("../controllers/authController");

router.get("/", isAuthenticated("admin"),
 (req, res) => {
  res.render("admin/dashboard", { user: req.session.user });
});

router.post("/add-patient", isAuthenticated("admin"), patientController.addPatient);
router.get("/patients", isAuthenticated("admin"), patientController.listPatients);
router.get("/add-patient", isAuthenticated("admin"), patientController.getAddPatientForm);

router.get("/patients/:id/edit", isAuthenticated("admin"), adminController.getEditPatientForm);
// POST update patient (admin edits basic info)
router.post("/patients/:id/edit", isAuthenticated("admin"), adminController.postEditPatient);
// Assign room
router.post("/patients/:id/assign-room", isAuthenticated("admin"), adminController.assignRoom);
// De-assign room
router.post("/patients/:id/deassign-room", isAuthenticated("admin"), adminController.deassignRoom);


router.get("/doctors", isAuthenticated("admin"), adminController.listDoctorsPage);
router.post("/add-doctor", isAuthenticated("admin"), adminController.addDoctor);

router.get("/nurses", isAuthenticated("admin"), adminController.listNursesPage);
router.post("/add-nurse", isAuthenticated("admin"), adminController.addNurse);
router.get("/logout", authController.logout);

module.exports = router;
