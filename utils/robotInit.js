const db = require("../config/firebase");

async function ensureRobotDefaults() {
  const ref = db.ref("RoboticVehicle");

  const snap = await ref.once("value");
  if (!snap.exists()) {
    await ref.set({
      BOXA: "CLOSED",
      BOXB: "CLOSED",
      Timings: {}
    });
    return;
  }

  const data = snap.val();
  const updates = {};

  if (!data.BOXA) updates["BOXA"] = "CLOSED";
  if (!data.BOXB) updates["BOXB"] = "CLOSED";
  if (!data.Timings) updates["Timings"] = {};

  if (Object.keys(updates).length) {
    await ref.update(updates);
  }
}

module.exports = ensureRobotDefaults;
