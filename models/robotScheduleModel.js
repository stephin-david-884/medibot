const db = require("../config/firebase");

const RobotSchedule = {

  async initializeRobot() {
    await db.ref("RoboticVehicle").update({
      BOXA: "CLOSED",
      BOXB: "CLOSED"
    });
  },

  async assignDelivery(time, room) {
    if (!time || !room) return;

    await db.ref(`RoboticVehicle/Timings/${time}`).set(room);
  },

  async removeDelivery(time) {
    if (!time) return;
    await db.ref(`RoboticVehicle/Timings/${time}`).remove();
  }

};

module.exports = RobotSchedule;
