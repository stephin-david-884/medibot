const db = require("../config/firebase");

exports.login = async (req, res) => {
  const { email, password, role } = req.body;

  try {
    let ref;

    if (role === "admin") {
      ref = db.ref("users");
    } else if (role === "doctor") {
      ref = db.ref("doctors");
    } else if (role === "nurse") {
      ref = db.ref("nurses");
    } else {
      return res.send("Invalid role selected");
    }

    const snapshot = await ref.once("value");
    const users = snapshot.val();

    let foundUser = null;
    for (let id in users) {
      if (users[id].email === email && users[id].password === password) {
        foundUser = { id, ...users[id] };  // include id
        break;
      }
    }


    if (!foundUser) {
      return res.render("auth/login", { error: "Invalid email or password" });
    }

    req.session.user = {
      id: foundUser.id || null,
      email: foundUser.email,
      role: role
    };

    if (role === "doctor") {
      req.session.user.department = foundUser.department || null;
    }


    // Redirect to role-specific dashboards
    if (role === "admin") return res.redirect("/admin");
    if (role === "doctor") return res.redirect("/doctor/dashboard");
    if (role === "nurse") return res.redirect("/nurse/dashboard");

  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).send("Error logging in");
  }
};


exports.logout = async (req,res) => {
  req.session.destroy(err => {
    if (err) return res.status(500).send("Error logging out");
    res.clearCookie("connect.sid"); 
    res.redirect("/");
  });
};
