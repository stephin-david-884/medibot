const robotDb = require("../config/firebaseRobot");

const RobotSchedule = {

  async initializeRobot() {
    await robotDb.ref("RoboticVehile").update({
      BOXA: "CLOSED",
      BOXB: "CLOSED"
    });
  },

  async assignDelivery(time, room) {
    if (!time || !room) return;

    // Hardware format: Timings/HH:MM = "A" | "B" | "AB"
    await robotDb.ref(`RoboticVehile/Timings/${time}`).set(String(room));
  },

  async removeDelivery(time) {
    if (!time) return;

    await robotDb.ref(`RoboticVehile/Timings/${time}`).remove();
  }

};

module.exports = RobotSchedule;
