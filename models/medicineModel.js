
const db = require("../config/firebase");

/**
 * Delete all medicines for a given patientId
 */
exports.deleteMedicinesForPatient = async (patientId) => {
  if (!patientId) return;
  const snap = await db.ref("medicines").orderByChild("patientId").equalTo(patientId).once("value");
  const data = snap.val();
  if (!data) return;
  const updates = {};
  Object.keys(data).forEach(key => updates[`medicines/${key}`] = null);
  return db.ref().update(updates);
};

/**
 * Create medicine documents for a patient.
 * medicinesArray: [{ name, dosage, timings: ["HH:MM", ...] }, ...]
 * patientInfo: { id, name, room, doctorId, doctorName, nurseId }
 *
 * This function will remove existing medicine docs for the patient and push new ones.
 */
exports.syncMedicinesForPatient = async (patientId, patientInfo, medicinesArray = []) => {
  if (!patientId) return;
  // First delete existing
  await exports.deleteMedicinesForPatient(patientId);

  if (!Array.isArray(medicinesArray) || medicinesArray.length === 0) return;

  const now = Date.now();
  const ref = db.ref("medicines");

  // push each medicine as its own doc
  const pushes = medicinesArray.map(med => {
    const medObj = {
      patientId,
      patientName: patientInfo.name || null,
      room: patientInfo.room || null,
      doctorId: patientInfo.doctorId || null,
      doctorName: patientInfo.doctorName || null,
      nurseId: patientInfo.nurseId || null,
      medicineName: med.name || null,
      dosage: med.dosage || null,
      timings: Array.isArray(med.timings) ? med.timings : [],
      createdAt: now
    };
    // ensure no undefined values
    Object.keys(medObj).forEach(k => {
      if (typeof medObj[k] === "undefined") medObj[k] = null;
    });
    return ref.push(medObj);
  });

  // Wait for all pushes (they return references)
  await Promise.all(pushes);
};

/**
 * Update room for all medicine docs of a patient (room can be string or null)
 */
exports.updateRoomForPatient = async (patientId, room) => {
  if (!patientId) return;
  const snap = await db.ref("medicines").orderByChild("patientId").equalTo(patientId).once("value");
  const data = snap.val();
  if (!data) return;
  const updates = {};
  Object.keys(data).forEach(key => {
    updates[`medicines/${key}/room`] = room === undefined ? null : room;
  });
  return db.ref().update(updates);
};
