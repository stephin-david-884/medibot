const admin = require("firebase-admin");

// Robot project service account
const robotServiceAccount = require("../robotServiceAccountKey.json");

// IMPORTANT: give it a NAME
const robotApp = admin.initializeApp(
  {
    credential: admin.credential.cert(robotServiceAccount),
    databaseURL: "https://meddcinedeliveryrobot-default-rtdb.firebaseio.com"
  },
  "robotApp"
);

// Export ROBOT database only
const robotDb = robotApp.database();
module.exports = robotDb;
