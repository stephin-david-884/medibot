const Patient = require('../models/patientModel');


exports.addPatient = async (req, res) => {
  try {
    const { name, age, gender, phone, department, bloodGroup, address } = req.body;

    // Build patient object
    const patientData = {
      name,
      age,
      gender,
      phone,
      department,
      bloodGroup,
      address,
      admitted: false,   // doctor will update later
      room: null         // initially no room assigned
    };

    const patientId = await Patient.addPatient(patientData);

    res.redirect("/admin/patients");
    // (Later we can redirect to /admin/patients instead of res.send)
  } catch (err) {
    console.error("Error adding patient:", err);
    res.status(500).send("❌ Error adding patient");
  }
};

exports.listPatients = async (req, res) => {
  try {
    const patients = await Patient.getAllPatients();
    res.render("admin/patients", { patients });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error fetching patients");
  }
};

exports.getAddPatientForm = async (req,res) => {
    try {
        res.render("admin/addPatients", );
    } catch (error) {
        console.error(error);
        
    }
}