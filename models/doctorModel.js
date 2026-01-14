const db = require("../config/firebase");

exports.addDoctor = async (doctorData) => {
  const newRef = db.ref("doctors").push();
  await newRef.set(doctorData);
  return newRef.key;
};

exports.getAllDoctors = async () => {
  const snapshot = await db.ref("doctors").once("value");
  const data = snapshot.val();
  if (!data) return [];
  return Object.entries(data).map(([id, doctor]) => ({
    id,
    ...doctor,
  }));
};

exports.getDoctorById = async (id) => {
  if (!id) return null;
  const snapshot = await db.ref("doctors/" + id).once("value");
  const data = snapshot.val();
  if (!data) return null;
  return { id, ...data };
};