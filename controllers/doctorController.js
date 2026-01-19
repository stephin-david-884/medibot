const Patient = require("../models/patientModel");
const Doctor = require("../models/doctorModel");
const Medicine = require("../models/medicineModel");
const db = require("../config/firebase");
const MedicineSchedule = require("../models/medicineScheduleModel");


function computeNextMedicineTime(medicines) {
  if (!Array.isArray(medicines) || medicines.length === 0) return { label: "-", minutes: null };
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const allTimes = [];
  medicines.forEach(m => {
    if (Array.isArray(m.timings)) {
      m.timings.forEach(t => {
        const [hh, mm] = String(t).split(":").map(Number);
        if (!isNaN(hh) && !isNaN(mm)) allTimes.push(hh * 60 + mm);
      });
    }
  });
  if (allTimes.length === 0) return { label: "-", minutes: null };
  allTimes.sort((a,b) => a - b);
  let next = allTimes.find(x => x > nowMinutes);
  let isTomorrow = false;
  if (next === undefined) { next = allTimes[0]; isTomorrow = true; }
  const hh = String(Math.floor(next / 60)).padStart(2, "0");
  const mm = String(next % 60).padStart(2, "0");
  const label = isTomorrow ? `${hh}:${mm} (tomorrow)` : `${hh}:${mm}`;
  const minutes = next - nowMinutes + (isTomorrow ? 24*60 : 0);
  return { label, minutes };
}

exports.dashboard = async (req, res) => {
  try {
    if (!req.session.user || req.session.user.role !== "doctor") {
      return res.redirect("/"); // not authenticated
    }

    // 1) Fetch the canonical doctor profile from DB (so name/department are fresh)
    const doctorId = req.session.user.id;
    let doctorProfile = req.session.user;
    if (doctorId) {
      const doc = await Doctor.getDoctorById(doctorId);
      if (doc) {
        doctorProfile = { ...doctorProfile, ...doc };
      }
    }

    // 2) Load patients for this doctor's department (preferred) or assigned to this doctor
    const department = doctorProfile.department || null;
    let patients = [];
    if (department) {
      patients = await Patient.getPatientsByDepartment(department);
    } else {
      patients = await Patient.getPatientsByDoctorId(doctorId);
    }

    // 3) Batch-fetch all doctors once (minimize DB calls)
    const doctorsSnap = await db.ref("doctors").once("value");
    const doctorsObj = doctorsSnap.val() || {};
    const doctorMap = {};
    Object.entries(doctorsObj).forEach(([id, d]) => {
      doctorMap[id] = d?.name || d?.email || "(no-name)";
    });

    // 4) Build patientRows with nextDose + resolved doctorName
    let upcomingSoon = 0;
    const patientRows = patients.map(p => {
      const doctorName = p.doctorId ? (doctorMap[p.doctorId] || p.doctorName || "-") : (p.doctorName || "-");
      const medResult = computeNextMedicineTime(Array.isArray(p.medicines) ? p.medicines : []);
      if (medResult.minutes !== null && medResult.minutes >= 0 && medResult.minutes <= 60) upcomingSoon++;
      return {
        id: p.id,
        name: p.name || "-",
        room: p.room || "-",
        admitted: !!p.admitted,
        disease: p.disease || "-",
        doctorName,
        medicines: Array.isArray(p.medicines) ? p.medicines : [],
        nextDoseLabel: medResult.label
      };
    });

    // 5) Stats
    const totalPatients = patientRows.length;
    const admittedCount = patientRows.filter(p => p.admitted).length;

    // 6) Render dashboard with live data
    res.render("doctor/dashboard", {
      title: "Doctor Dashboard",
      doctor: doctorProfile,
      stats: {
        totalPatients,
        admittedCount,
        upcomingSoon
      },
      patients: patientRows
    });

  } catch (err) {
    console.error("Error loading doctor dashboard:", err);
    res.status(500).send("Error loading dashboard");
  }
};

exports.listPatients = async (req, res) => {
  try {
    // doctor’s department from session
    const doctorDept = req.session.user.department;  

    // get all patients
    const patients = await Patient.getAllPatients();

    // filter by department
    const filteredPatients = Object.values(patients).filter(
      (patient) => patient.department === doctorDept
    );

    res.render("doctor/patients", { patients: filteredPatients });
  } catch (err) {
    console.error("Error fetching patients:", err);
    res.status(500).send("Error fetching patients");
  }
};


exports.viewPatient = async (req, res) => {
  try {
    const patientId = req.params.id;
    const patient = await Patient.getPatientById(patientId); // now returns {id, ...}

    if (!patient) return res.status(404).send("Patient not found");

    // get nurses for drop-down
    const nurseSnap = await db.ref("nurses").once("value");
    const nurses = nurseSnap.val()
      ? Object.entries(nurseSnap.val()).map(([id, n]) => ({ id, ...n }))
      : [];

    res.render("doctor/patientDetails", { patient, nurses });
  } catch (err) {
    console.error("Error fetching patient:", err);
    res.status(500).send("Error fetching patient details");
  }
};

// Handle doctor updating patient details
exports.updatePatient = async (req, res) => {
  try {
    const patientId = req.params.id;

    // ensure we have an authenticated doctor in session
    const doctorSession = req.session.user;
    if (!doctorSession || doctorSession.role !== "doctor") {
      return res.status(403).send("Not authorized");
    }

    const { admitted, nurseId, medicines, disease } = req.body;

    // Parse medicines safely (frontend sends JSON string)
    let parsedMedicines = [];
    try {
      parsedMedicines = medicines ? JSON.parse(medicines) : [];
    } catch (err) {
      console.warn("Could not parse medicines JSON, using empty array", err);
      parsedMedicines = [];
    }

    const admittedBool = admitted === "yes";

    // derive doctor info from session (fall back to null)
    const doctorId = doctorSession.id || null;
    let doctorName = doctorSession.name || null;

    if (!doctorName && doctorId) {
      const doctorSnap = await db.ref("doctors/" + doctorId).once("value");
      const doctorData = doctorSnap.val();
      if (doctorData && doctorData.name) {
        doctorName = doctorData.name;
      }
    }

    // final fallback to email if nothing found
    if (!doctorName && doctorSession.email) {
      doctorName = doctorSession.email;
    }

    // build update object but DON'T include undefined values
    const updateData = {
      admitted: admittedBool,
      nurseId: nurseId ? nurseId : null,
      medicines: parsedMedicines,
      disease: (typeof disease !== "undefined" && disease !== "") ? disease : null,
      doctorId: doctorId,
      doctorName: doctorName
    };

    // remove any keys with value === undefined (just in case)
    Object.keys(updateData).forEach(k => {
      if (typeof updateData[k] === "undefined") delete updateData[k];
    });

    // Now perform update (null values are allowed — they delete the field)
    await db.ref("patients/" + patientId).update(updateData);

    // Fetch latest patient snapshot (to get patient name & room & nurseId)
    const patientSnap = await db.ref("patients/" + patientId).once("value");
    const patientObj = patientSnap.val() || {};
    const patientInfo = {
      id: patientId,
      name: patientObj.name || null,
      room: patientObj.room || null,
      doctorId: updateData.doctorId || patientObj.doctorId || null,
      doctorName: updateData.doctorName || patientObj.doctorName || null,
      nurseId: updateData.nurseId || patientObj.nurseId || null
    };

    // Medicines collection sync logic (patient-view & nurse-view)
    if (admittedBool) {
      await Medicine.syncMedicinesForPatient(patientId, patientInfo, parsedMedicines);

      if (patientInfo.room) {
        await Medicine.updateRoomForPatient(patientId, patientInfo.room);
      }
    } else {
      await Medicine.deleteMedicinesForPatient(patientId);
    }

    // 🚑 ROBOT-FACING MEDICINE SCHEDULE LOGIC (time-based)
    if (admittedBool) {
      await MedicineSchedule.upsertSchedules(patientInfo, parsedMedicines);
    } else {
      await MedicineSchedule.deleteSchedules(patientId);
    }


    return res.redirect("/doctor/patients");
  } catch (err) {
    console.error("Error updating patient:", err);
    return res.status(500).send("Error updating patient");
  }
};


