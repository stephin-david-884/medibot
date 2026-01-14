const express = require("express");
const router = express.Router();
const doctorController = require("../controllers/doctorController");
const {isAuthenticated} = require("../middleware/authMiddleware");
const authController = require("../controllers/authController");

router.get("/dashboard", isAuthenticated("doctor"), doctorController.dashboard);

router.get("/patients", isAuthenticated("doctor"), doctorController.listPatients);

// Patient details page
router.get("/patients/:id", isAuthenticated("doctor"), doctorController.viewPatient);

router.post("/patients/:id/update", isAuthenticated("doctor"), doctorController.updatePatient);

router.get("/logout", authController.logout)



module.exports = router;
