// =====================================================================
// 04 - Cookies and sessions (Express + EJS + cookie-parser + express-session)
//
//   GET  /                 home: visit counter (signed cookie), your notes (session)
//   GET  /login            name form
//   POST /login            start a NEW session with the name  -> redirect /
//   POST /logout           destroy the session                 -> redirect /
//   POST /notes            add a note (logged in only)        -> redirect /
//   POST /notes/clear      empty the list (logged in only)    -> redirect /
//   GET  /settings         theme form
//   POST /settings         save the theme in a cookie (30 days)
//   POST /settings/reset   delete the theme cookie
//
// COOKIE  = stored in the BROWSER. The user can read and change it.
//           Fine for preferences. "signed" detects tampering but doesn't hide the value.
// SESSION = stored on the SERVER. The browser only holds its id (cookie "sid").
//           Use it for who is logged in, carts, anything the user must not edit.
//
// Run:    npm install
//         node app.js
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

// ---------- home ----------
app.get('/', function (req, res) {
  // a SIGNED cookie: if someone edits it, req.signedCookies.visits is false -> we start again at 0
  const visits = (parseInt(req.signedCookies.visits) || 0) + 1;
  res.cookie('visits', String(visits), { signed: true, httpOnly: true, maxAge: 365 * DAY });   // BEFORE render
  res.render('index', { visits: visits, notes: req.session.notes || [], msg: takeMsg(req) });
});

// ---------- log in / log out ----------
app.get('/login', function (req, res) {
  res.render('login', { msg: takeMsg(req), error: null, name: '' });
});

app.post('/login', function (req, res) {
  const name = (req.body.name || '').trim();
  if (!/^[A-Za-z ]{2,20}$/.test(name)) {                   // CHANGE: your rule
    return res.status(400).render('login', { msg: null, error: 'Your name must be 2 to 20 letters.', name: name });
  }
  req.session.regenerate(function (err) {                  // a NEW session id when someone logs in
    if (err) return res.status(500).send('Session error');
    req.session.username = name;
    flash(req, 'Welcome, ' + name + '!');
    res.redirect('/');
  });
});

app.post('/logout', function (req, res) {
  req.session.destroy(function () {
    res.clearCookie('sid');                                // the same name as in session({ name })
    res.redirect('/');
  });
});

// ---------- a per-user list kept in the session (like a cart) ----------
app.post('/notes', requireLogin, function (req, res) {
  const text = (req.body.text || '').trim();
  if (text.length < 1 || text.length > 100) {
    flash(req, 'A note must be 1 to 100 characters.');
    return res.redirect('/');
  }
  req.session.notes = req.session.notes || [];             // create the list the first time
  req.session.notes.push(text);
  flash(req, 'Note added.');
  res.redirect('/');
});

app.post('/notes/clear', requireLogin, function (req, res) {
  req.session.notes = [];
  flash(req, 'Notes cleared.');
  res.redirect('/');
});

// ---------- a preference kept in a plain cookie ----------
app.get('/settings', function (req, res) {
  res.render('settings', { themes: THEMES, msg: takeMsg(req) });
});

app.post('/settings', function (req, res) {
  const theme = THEMES.includes(req.body.theme) ? req.body.theme : 'light';   // only allowed values
  res.cookie('theme', theme, { maxAge: 30 * DAY, httpOnly: true, sameSite: 'lax' });
  flash(req, 'Theme saved.');
  res.redirect('/');
});

app.post('/settings/reset', function (req, res) {
  res.clearCookie('theme');
  flash(req, 'Theme reset.');
  res.redirect('/');
});

// ---------- 404: after ALL routes ----------
app.use(function (req, res) {
  res.status(404).render('404');
});

app.listen(3000, function () { console.log('http://localhost:3000'); });
