const Patient = require("../models/patientModel");
const Doctor = require("../models/doctorModel");
const Nurse = require("../models/nurseModel");
const Medicine = require("../models/medicineModel");
const MedicineSchedule = require("../models/medicineScheduleModel");
const db = require("../config/firebase");

exports.listPatients = async (req, res) => {
  try {
    const patients = await Patient.getAllPatients();
    res.render("patient/list", { patients });
  } catch (error) {
    res.status(500).send("Error retrieving patients");
  }
}

exports.addDoctor = async (req, res) => {
  try {
    const { name, email, phone, department, password } = req.body;

    const doctorData = {
      name,
      email,
      phone,
      department,
      password,   // TODO: hash later
    };

    const doctorId = await Doctor.addDoctor(doctorData);

    console.log("Doctor added:", doctorId);
    res.redirect("/admin/doctors");
  } catch (err) {
    console.error("Error adding doctor:", err);
    res.status(500).send("Error adding doctor");
  }
};

// List doctors (with form)
exports.listDoctorsPage = async (req, res) => {
  try {
    const doctors = await Doctor.getAllDoctors();
    res.render("admin/doctors", { doctors });
  } catch (err) {
    console.error("Error fetching doctors:", err);
    res.status(500).send("Error fetching doctors");
  }
};

exports.addNurse = async (req, res) => {
  try {
    const { name, email, phone, department, password } = req.body;

    const nurseData = {
      name,
      email,
      phone,
      // department,
      password,   // TODO: hash later
    };

    const nurseId = await Nurse.addNurse(nurseData);

    console.log("Nurse added:", nurseId);
    res.redirect("/admin/nurses");
  } catch (err) {
    console.error("Error adding nurse:", err);
    res.status(500).send("Error adding nurse");
  }
};

// List nurses (with form)
exports.listNursesPage = async (req, res) => {
  try {
    const nurses = await Nurse.getAllNurses();
    res.render("admin/nurses", { nurses });
  } catch (err) {
    console.error("Error fetching nurses:", err);
    res.status(500).send("Error fetching nurses");
  }
};

exports.assignRoom = async (req, res) => {
  try {
    const patientId = req.params.id;
    const { room } = req.body;

    // check if room is already taken
    const snapshot = await db.ref("patients").once("value");
    const patients = snapshot.val() || {};

    const isTaken = Object.values(patients).some(
      p => p.room === room
    );

    if (isTaken) {
      return res.status(400).send("Room already occupied");
    }

    // update patient with room
    await db.ref("patients/" + patientId).update({ room });

    // Update room field in medicines collection for that patient
    await Medicine.updateRoomForPatient(patientId, room);

    // Update room in robot-facing medicine schedules
    await MedicineSchedule.updateRoom(patientId, room);

    res.redirect("/admin/patients");
  } catch (err) {
    console.error("Error assigning room:", err);
    res.status(500).send("Error assigning room");
  }
};

// De-assign room from patient
exports.deassignRoom = async (req, res) => {
  try {
    const patientId = req.params.id;

    // Remove room and mark patient as not admitted
    await db.ref("patients/" + patientId).update({ 
      room: null,
      admitted: false 
    });

    // Remove nurse-facing medicines
    await Medicine.deleteMedicinesForPatient(patientId);

    // Remove robot-facing schedules
    await MedicineSchedule.deleteSchedules(patientId);


    res.redirect("/admin/patients");
  } catch (err) {
    console.error("Error de-assigning room:", err);
    res.status(500).send("Error de-assigning room");
  }
};

exports.getEditPatientForm = async (req, res) => {
  try {
    const patientId = req.params.id;
    const patient = await Patient.getPatientById(patientId);
    if (!patient) return res.status(404).send("Patient not found");

    // If you want to provide departments or other selects, define them here
    const departments = ["Physician", "Dermatology", "Neurology", "Cardiology", "Psychiatrist"];

    res.render("admin/editPatient", {
      title: "Edit Patient",
      patient,
      departments
    });
  } catch (err) {
    console.error("Error loading edit form:", err);
    res.status(500).send("Error loading edit form");
  }
};

exports.postEditPatient = async (req, res) => {
  try {
    const patientId = req.params.id;
    const { name, age, gender, phone, department, bloodGroup, address } = req.body;

    // Basic server-side validation (expand as needed)
    if (!name || !age) {
      return res.status(400).send("Name and age are required");
    }

    const updateData = {
      name: name.trim(),
      age: Number(age) || null,
      gender: gender || null,
      phone: phone ? phone.trim() : null,
      department: department || null,
      bloodGroup: bloodGroup || null,
      address: address ? address.trim() : null
    };

    // Use model helper to safely update
    await Patient.updatePatient(patientId, updateData);

    res.redirect("/admin/patients");
  } catch (err) {
    console.error("Error updating patient:", err);
    res.status(500).send("Error updating patient");
  }
};
