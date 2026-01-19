const express = require("express");
const router = express.Router();
const nurseController = require("../controllers/nurseController");
const authController = require("../controllers/authController");
const {isAuthenticated} = require("../middleware/authMiddleware");

router.get("/dashboard", isAuthenticated("nurse"), nurseController.dashboard);

router.get("/medicines", isAuthenticated("nurse"), nurseController.medicinesList);

router.get("/patients/:id", isAuthenticated("nurse"), nurseController.viewPatient);

router.get("/logout", authController.logout);

router.post("/robot-assign", isAuthenticated("nurse"), nurseController.assignToRobot)


module.exports = router;
