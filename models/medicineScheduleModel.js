const db = require("../config/firebase");

/**
 * medicineSchedules
 * └── HH:MM
 *     └── roomXXX
 *         └── autoKey
 *             ├── patientId
 *             ├── patientName
 *             ├── medicine
 *             ├── dosage
 *             ├── doctorName
 *             ├── status
 */

const MedicineSchedule = {

  /**
   * Create medicine schedules (NO overwrite)
   * Called when doctor admits patient & assigns medicines
   */
  async upsertSchedules(patientInfo, medicines) {
    if (!patientInfo || !patientInfo.id) return;
    if (!Array.isArray(medicines) || medicines.length === 0) return;

    for (const med of medicines) {
      if (!Array.isArray(med.timings)) continue;

      for (const time of med.timings) {
        if (!time) continue;

        const roomKey = patientInfo.room || "unassigned";

        // push() ensures multiple medicines at same time & room
        const ref = db
          .ref(`medicineSchedules/${time}/${roomKey}`)
          .push();

        await ref.set({
          patientId: patientInfo.id,
          patientName: patientInfo.name || "-",
          medicine: med.name || "-",
          dosage: med.dosage || "-",
          doctorName: patientInfo.doctorName || "-",
          status: "pending" // robot updates later
        });
      }
    }
  },

  /**
   * Update room number when admin assigns room
   * Moves ALL medicine entries for that patient
   */
  async updateRoom(patientId, newRoom) {
    if (!patientId || !newRoom) return;

    const snap = await db.ref("medicineSchedules").once("value");
    const schedules = snap.val() || {};

    const updates = {};

    Object.entries(schedules).forEach(([time, rooms]) => {
      Object.entries(rooms || {}).forEach(([room, meds]) => {
        Object.entries(meds || {}).forEach(([key, data]) => {
          if (data.patientId === patientId) {

            // remove old room entry
            updates[`medicineSchedules/${time}/${room}/${key}`] = null;

            // move to new room
            updates[`medicineSchedules/${time}/${newRoom}/${key}`] = {
              ...data
            };
          }
        });
      });
    });

    if (Object.keys(updates).length > 0) {
      await db.ref().update(updates);
    }
  },

  /**
   * Delete all medicine schedules for a patient
   */
  async deleteSchedules(patientId) {
    if (!patientId) return;

    const snap = await db.ref("medicineSchedules").once("value");
    const schedules = snap.val() || {};

    const updates = {};

    Object.entries(schedules).forEach(([time, rooms]) => {
      Object.entries(rooms || {}).forEach(([room, meds]) => {
        Object.entries(meds || {}).forEach(([key, data]) => {
          if (data.patientId === patientId) {
            updates[`medicineSchedules/${time}/${room}/${key}`] = null;
          }
        });
      });
    });

    if (Object.keys(updates).length > 0) {
      await db.ref().update(updates);
    }
  }
};

module.exports = MedicineSchedule;
