// =====================================================================
// TEST TEMPLATE 04 - COOKIES AND SESSIONS: the setup is done, the ROUTES are yours.
//
// Done for you: requires, cookie-parser and express-session set up, the
//               res.locals middleware, flash/takeMsg, requireLogin and the 404 page.
// Each route below is declared but EMPTY, with numbered hints. An empty
// route never answers, so its page loads forever until you fill it in.
//
// Run:    npm install
//         node app.js
// Stuck:  the filled-in version is labs/04-cookies-sessions/app.js
// =====================================================================
const express = require('express');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const path = require('path');

const app = express();
const SECRET = process.env.SECRET || 'change-this-secret';   // signs cookies and the session id
const THEMES = ['light', 'dark'];                            // CHANGE: your allowed values
const DAY = 24 * 60 * 60 * 1000;                             // maxAge is in MILLISECONDS

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(SECRET));                 // fills req.cookies and req.signedCookies
app.use(session({
  name: 'sid',                                 // the cookie that holds the session id
  secret: SECRET,
  resave: false,
  saveUninitialized: false,                    // no session until we store something in it
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 30 * 60 * 1000 }   // 30 minutes
}));

// every view gets these, without passing them in each res.render
app.use(function (req, res, next) {
  res.locals.username = req.session.username;                                  // undefined = logged out
  res.locals.theme = THEMES.includes(req.cookies.theme) ? req.cookies.theme : 'light';   // never trust a cookie
  next();
});

// a message shown ONCE: store it, redirect, then read and delete it
function flash(req, text) { req.session.msg = text; }
function takeMsg(req) {
  const msg = req.session.msg;
  delete req.session.msg;
  return msg;
}

// put it in front of any route that needs a logged-in user
function requireLogin(req, res, next) {
  if (req.session.username) return next();
  flash(req, 'Please log in first.');
  res.redirect('/login');
}

// =====================================================================
// YOUR ROUTES. Fill them in from top to bottom, restarting after each one.
// Helpers you can call: flash(req, text), takeMsg(req), requireLogin (a middleware)
// res.locals.username and res.locals.theme are already set for every view.
// =====================================================================

// ---------- home ----------
app.get('/', function (req, res) {
  // 1. visits = (parseInt(req.signedCookies.visits) || 0) + 1      (a tampered cookie reads as false -> 0)
  // 2. res.cookie('visits', String(visits), { signed: true, httpOnly: true, maxAge: 365 * DAY })   BEFORE render
  // 3. render 'index' with visits, notes: req.session.notes || [], msg: takeMsg(req)
});

// ---------- log in / log out ----------
app.get('/login', function (req, res) {
  // 1. render 'login' with msg: takeMsg(req), error: null, name: ''
});

app.post('/login', function (req, res) {
  // 1. name = req.body.name, trimmed
  // 2. if it doesn't match /^[A-Za-z ]{2,20}$/: return status 400 + render 'login' with msg: null,
  //    error: 'Your name must be 2 to 20 letters.', name
  // 3. req.session.regenerate(function (err) { ... })   a NEW session id at login. Inside:
  //      if err: status 500; otherwise req.session.username = name, flash a welcome, redirect '/'
});

app.post('/logout', function (req, res) {
  // 1. req.session.destroy(function () { ... }). Inside: res.clearCookie('sid'), then redirect '/'
});

// ---------- a per-user list kept in the session (the cart pattern) ----------
app.post('/notes', requireLogin, function (req, res) {
  // 1. text = req.body.text, trimmed
  // 2. if it's not 1 to 100 characters: flash the error and return a redirect to '/'
  // 3. req.session.notes = req.session.notes || [];   then push the text
  // 4. flash 'Note added.' and redirect '/'
});

app.post('/notes/clear', requireLogin, function (req, res) {
  // 1. req.session.notes = []; flash; redirect '/'
});

// ---------- a preference kept in a plain cookie ----------
app.get('/settings', function (req, res) {
  // 1. render 'settings' with themes: THEMES, msg: takeMsg(req)
});

app.post('/settings', function (req, res) {
  // 1. theme = req.body.theme if THEMES includes it, else 'light'     (never trust input)
  // 2. res.cookie('theme', theme, { maxAge: 30 * DAY, httpOnly: true, sameSite: 'lax' })
  // 3. flash 'Theme saved.' and redirect '/'
});

app.post('/settings/reset', function (req, res) {
  // 1. res.clearCookie('theme'); flash; redirect '/'
});

// =====================================================================
// Done for you below this line
// =====================================================================

// ---------- 404: after ALL routes ----------
app.use(function (req, res) {
  res.status(404).render('404');
});

app.listen(3000, function () { console.log('http://localhost:3000'); });
