// CMPS 278 - Practice Set - Exercise 4: Cookies and Sessions Demo
// npm install express cookie-parser express-session
// node demo.js   ->   http://localhost:3003/

const express = require("express");
const cookieParser = require("cookie-parser");
const session = require("express-session");

const app = express();
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(session({
  name: "sessionId",
  secret: process.env.SESSION_SECRET || "local-demo-secret-not-for-production",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: false, maxAge: 30 * 60 * 1000 }
}));

app.get("/", (req, res) => {
  // counter 1: stored in a cookie (in the browser) for one day
  let cookieVisits = Number(req.cookies.visits) || 0;
  cookieVisits++;
  res.cookie("visits", String(cookieVisits),
    { maxAge: 24 * 60 * 60 * 1000, httpOnly: true, sameSite: "lax" });

  // counter 2: stored in the session (on the server)
  req.session.visits = (req.session.visits || 0) + 1;

  const username = req.session.username || "Guest";
  res.send(`
    <h1>Cookies and Sessions Demo</h1>
    <h2>Welcome, ${username}!</h2>
    <p>Cookie visits: ${cookieVisits}</p>
    <p>Session visits: ${req.session.visits}</p>
    <form action="/login" method="POST">
      <input name="username" placeholder="Username" required>
      <button type="submit">Log in</button>
    </form>
    <form action="/logout" method="POST"><button type="submit">Log out</button></form>
    <form action="/clear-cookie" method="POST"><button type="submit">Clear visit cookie</button></form>
    <p><a href="/">Visit again</a></p>`);
});

app.post("/login", (req, res, next) => {
  const username = req.body.username;
  if (typeof username !== "string" || !/^[A-Za-z0-9_]{1,30}$/.test(username)) {
    return res.status(400).send("Invalid username");
  }
  req.session.regenerate(err => {
    if (err) return next(err);
    req.session.username = username;
    req.session.save(err => {
      if (err) return next(err);
      res.redirect("/");
    });
  });
});

app.post("/logout", (req, res, next) => {
  req.session.destroy(err => {
    if (err) return next(err);
    res.clearCookie("sessionId", { httpOnly: true, sameSite: "lax" });
    res.redirect("/");
  });
});

app.post("/clear-cookie", (req, res) => {
  res.clearCookie("visits", { httpOnly: true, sameSite: "lax" });
  res.redirect("/");
});

app.listen(3003, () => console.log("Demo running at http://localhost:3003/"));
