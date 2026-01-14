const db = require('../config/firebase');
const patientRef = db.ref('patients');

exports.addPatient = async (patientData) => {
  const newRef = db.ref("patients").push(); // auto-generate unique ID
  await newRef.set(patientData);
  return newRef.key; // return patient ID
};

exports.getAllPatients = async () => {
  const snapshot = await db.ref("patients").once("value");
  const data = snapshot.val();

  if (!data) return []; // if no patients exist

  // Convert {id: {...}} → [{id, ...}]
  return Object.entries(data).map(([id, patient]) => ({
    id,
    ...patient,
  }));
};

exports.getPatientById = async (id) => {
  const snapshot = await db.ref("patients/" + id).once("value");
  const data = snapshot.val();
  if (!data) return null;
  return { id, ...data }; // <-- include id here
};

exports.assignRoom = async (id, room) => {
  await db.ref("patients/" + id).update({ room });
};

exports.getPatientsByNurse = async (nurseId) => {
  const snapshot = await db.ref("patients").once("value");
  const data = snapshot.val();
  if (!data) return [];
  return Object.entries(data)
    .filter(([id, p]) => p.nurseId === nurseId)
    .map(([id, p]) => ({ id, ...p }));
};

exports.getPatientsByDepartment = async (department) => {
  const snapshot = await db.ref("patients").once("value");
  const data = snapshot.val();
  if (!data) return [];
  return Object.entries(data)
    .filter(([id, p]) => p.department === department)
    .map(([id, p]) => ({ id, ...p }));
};

exports.getPatientsByDoctorId = async (doctorId) => {
  const snapshot = await db.ref("patients").once("value");
  const data = snapshot.val();
  if (!data) return [];
  return Object.entries(data)
    .filter(([id, p]) => p.doctorId === doctorId)
    .map(([id, p]) => ({ id, ...p }));
};

exports.updatePatient = async (id, data) => {
  if (!id) throw new Error("Patient id is required");
  // remove undefined keys
  Object.keys(data).forEach(k => {
    if (typeof data[k] === "undefined") delete data[k];
  });
  await db.ref("patients/" + id).update(data);
};
