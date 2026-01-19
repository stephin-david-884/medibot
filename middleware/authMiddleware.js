// Middleware to check if user is logged in
exports.isAuthenticated = (role) => {
  return (req, res, next) => {
    if (!req.session.user) {
      return res.redirect("/"); // redirect to login if not logged in
    }

    if (role && req.session.user.role !== role) {
      return res.render("auth/pagenotfound" ); // role-based access control
    }

    next();
  };
};
