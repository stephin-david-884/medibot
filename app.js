const express = require('express');
const path = require('path');
const session = require('express-session');
const nocache = require('nocache')

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.use(nocache());
app.use(session({
  secret: "supersecretkey",   // change to strong key in production
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false }   // set true if HTTPS
}));



// 🔹 Prevent caching of protected pages
app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  res.setHeader("Surrogate-Control", "no-store");
  next();
});


app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

const routes = require("./routes");
app.use("/", routes);

app.use((req, res, next) => {
  res.status(404).render("auth/pagenotfound");
})

const PORT = 3000;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));    


