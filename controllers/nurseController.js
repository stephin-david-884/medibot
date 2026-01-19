const Nurse = require("../models/nurseModel");
const Patient = require("../models/patientModel");
const Doctor = require("../models/doctorModel");
const db = require("../config/firebase")
const RobotSchedule = require("../models/robotScheduleModel");
const ensureRobotDefaults = require("../utils/robotInit");

exports.dashboard = async (req, res) => {
  try {
    if (!req.session.user || req.session.user.role !== "nurse") {
      return res.redirect("/login");
    }

    // Fetch full nurse details from Firebase
    const nurseData = await Nurse.getNurseByEmail(req.session.user.email);

    if (!nurseData) {
      console.error("Nurse not found in database");
      return res.status(404).send("Nurse not found");
    }

    res.render("nurse/dashboard", {
      title: "Nurse Dashboard",
      nurse: nurseData, // pass full details
    });
  } catch (err) {
    console.error("Error loading nurse dashboard:", err);
    res.status(500).send("Error loading dashboard");
  }
};

function computeNextMedicineTime(medicines) {
  if (!Array.isArray(medicines) || medicines.length === 0) return "-";

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const allTimes = [];

  medicines.forEach(m => {
    if (Array.isArray(m.timings)) {
      m.timings.forEach(t => {
        const [hh, mm] = t.split(":").map(Number);
        if (!isNaN(hh) && !isNaN(mm)) {
          allTimes.push(hh * 60 + mm);
        }
      });
    }
  });

  if (allTimes.length === 0) return "-";

  // Sort times ascending
  allTimes.sort((a, b) => a - b);

  // Find next dose today or next day
  let nextTimeMinutes = allTimes.find(m => m > nowMinutes);
  let isTomorrow = false;
  if (nextTimeMinutes === undefined) {
    nextTimeMinutes = allTimes[0]; // earliest tomorrow
    isTomorrow = true;
  }

  const hh = String(Math.floor(nextTimeMinutes / 60)).padStart(2, "0");
  const mm = String(nextTimeMinutes % 60).padStart(2, "0");

  return isTomorrow ? `${hh}:${mm} (tomorrow)` : `${hh}:${mm}`;
}

exports.medicinesList = async (req, res) => {
  try {
    const nurseId = req.session.user?.id;
    if (!nurseId) return res.redirect("/");

    // Fetch all patients assigned to this nurse
    const patients = await Patient.getPatientsByNurse(nurseId);

    const admittedPatients = patients.filter(p => p.admitted);

    // Batch fetch all doctors to avoid multiple calls
    const snapshot = await require("../config/firebase").ref("doctors").once("value");
    const doctorData = snapshot.val() || {};
    const doctorMap = {};
    Object.entries(doctorData).forEach(([id, d]) => {
      doctorMap[id] = d.name || d.email || "-";
    });

    const rows = admittedPatients.map(p => {
      const doctorName = p.doctorId ? doctorMap[p.doctorId] || "-" : p.doctorName || "-";
      const nextTime = computeNextMedicineTime(p.medicines);

      return {
        id: p.id,
        room: p.room || "-",
        name: p.name || "-",
        doctor: doctorName,
        disease: p.disease || "-",
        medicines: Array.isArray(p.medicines) ? p.medicines : [],
        nextMedicineTime: nextTime,
        admitted: !!p.admitted
      };
    });

    res.render("nurse/medicines", {
      title: "Medicine Stock & Schedule",
      assignedPatients: rows,
      nurse: req.session.user
    });

  } catch (err) {
    console.error("Error loading medicines list:", err);
    res.status(500).send("Error loading medicines list");
  }
};

exports.viewPatient = async (req, res) => {
  try {
    const nurseId = req.session.user?.id;
    const patientId = req.params.id;

    if (!nurseId) return res.redirect("/");

    // Fetch patient from Firebase
    const snapshot = await db.ref(`patients/${patientId}`).once("value");
    const patient = snapshot.val();

    if (!patient) return res.status(404).send("Patient not found");

    // Check if nurse is assigned to this patient
    if (patient.nurseId !== nurseId) {
      return res.status(403).send("You do not have access to this patient");
    }

    // Fetch doctor name
    let doctorName = "-";
    if (patient.doctorId) {
      const doctorSnap = await db.ref(`doctors/${patient.doctorId}`).once("value");
      const doctorData = doctorSnap.val();
      doctorName = doctorData?.name || doctorData?.email || "-";
    }

    // Render nurse view page
    res.render("nurse/patientDetails", {
      title: `Patient: ${patient.name}`,
      nurse: req.session.user,
      patient: {
        id: patientId,
        ...patient,
        doctorName,
        medicines: patient.medicines || []
      }
    });
  } catch (err) {
    console.error("Error loading patient for nurse:", err);
    res.status(500).send("Error loading patient details");
  }
};

exports.assignToRobot = async (req, res) => {
  try {
    const { time, room } = req.body;

    await RobotSchedule.assignDelivery(time, room);

    res.redirect("/nurse/medicines");
  } catch (err) {
    console.error("Robot assignment error:", err);
    res.status(500).send("Robot assignment failed");
  }
};

exports.assignToRobot = async (req, res) => {
  try {
    const { time, room, box } = req.body;

    if (!time || !room || !box) {
      return res.status(400).send("Invalid robot assignment");
    }

    // 1️⃣ Ensure BOXA / BOXB defaults exist
    await ensureRobotDefaults();

    // 2️⃣ Write timing → box mapping
    // Hardware expects: Timings/HH:MM = "A" or "B"
    await db.ref(`RoboticVehicle/Timings/${time}`).set(String(room));

    // 3️⃣ DO NOT touch BOXA / BOXB state here
    // Robot firmware updates those

    return res.redirect("/nurse/medicines");
  } catch (err) {
    console.error("Robot assign error:", err);
    return res.status(500).send("Failed to assign robot timing");
  }
};

