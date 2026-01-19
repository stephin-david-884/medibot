const express = require("express");
const router = express.Router();

const authRoutes = require('./authRoutes');
const adminRoutes = require("./adminRoutes");
const doctorRoutes = require("./doctorRoutes");
const nurseRoutes = require("./nurseRoutes");

router.use("/auth", authRoutes);
router.use("/admin", adminRoutes);
router.use("/doctor", doctorRoutes);
router.use("/nurse", nurseRoutes);

router.get("/", (req, res) => {
  res.render("auth/login", { title: "Login Page" });
});



module.exports = router;
