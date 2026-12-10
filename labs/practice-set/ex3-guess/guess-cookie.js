// Part A: the game state lives in COOKIES (deliberately cheatable)
const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

const OPTS = { httpOnly: true, sameSite: 'lax' };

function newSecret() { return Math.floor(Math.random() * 100) + 1; }

function show(res, msg, msgClass, over) {
  res.render('game', { partB: false, msg: msg, msgClass: msgClass, over: over, guesses: [] });
}

app.get('/', function (req, res) {
  if (!req.cookies.secret) {                       // start a game
    res.cookie('secret', String(newSecret()), OPTS);
    res.cookie('attempts', '0', OPTS);
  }
  show(res, null, '', false);
});

app.post('/guess', function (req, res) {
  let secret = parseInt(req.cookies.secret);
  let attempts = parseInt(req.cookies.attempts) || 0;
  if (!secret) { secret = newSecret(); attempts = 0; res.cookie('secret', String(secret), OPTS); }
  const guess = parseInt(req.body.guess);
  if (!(guess >= 1 && guess <= 100)) return show(res, 'Enter a whole number from 1 to 100.', 'hint', false);
  attempts++;
  if (guess === secret) {
    res.clearCookie('secret', OPTS);
    res.clearCookie('attempts', OPTS);
    return show(res, 'Correct! ' + secret + ' in ' + attempts + ' guess(es).', 'win', true);
  }
  res.cookie('attempts', String(attempts), OPTS);
  show(res, guess + (guess < secret ? ' is too low.' : ' is too high.'), 'hint', false);
});

app.post('/new', function (req, res) {
  res.cookie('secret', String(newSecret()), OPTS);
  res.cookie('attempts', '0', OPTS);
  res.redirect('/');
});

app.listen(3002, function () { console.log('Part A on http://localhost:3002'); });

/* Cheats (DevTools > Application > Cookies):
   (a) win in one guess: read the "secret" cookie's value and type it in.
   (b) a negative count: set "attempts" to -5, then win: "Correct! 42 in -4 guess(es)."
   (c) choose the secret: set "secret" to 50, then guess 50.
   httpOnly only stops JAVASCRIPT on the page (document.cookie) from reading the cookie.
   The user owns the browser: DevTools can show and edit every cookie. The rule broken:
   never store secrets or game/business state the user must not change in plain cookies,
   and never trust a cookie's value; keep it on the server (a session) or sign it. */
