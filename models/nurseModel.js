const db = require("../config/firebase");

exports.addNurse = async (nurseData) => {
  const newRef = db.ref("nurses").push();
  await newRef.set(nurseData);
  return newRef.key;
};

exports.getAllNurses = async () => {
  const snapshot = await db.ref("nurses").once("value");
  const data = snapshot.val();
  if (!data) return [];
  return Object.entries(data).map(([id, nurse]) => ({
    id,
    ...nurse,
  }));
};

exports.getNurseByEmail = async (email) => {
  const snapshot = await db.ref("nurses").once("value");
  const nurses = snapshot.val();
  if (!nurses) return null;

  for (const id in nurses) {
    if (nurses[id].email === email) {
      return { id, ...nurses[id] };
    }
  }

  return null; // not found
};
