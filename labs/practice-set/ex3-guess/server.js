// Part B: the game lives in the SESSION, the best score in a SIGNED cookie
const express = require('express');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const path = require('path');

const SECRET = 'guess-the-number-secret';
const MAX_GUESSES = 10;
const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser(SECRET));                        // the secret enables signed cookies
app.use(session({ secret: SECRET, resave: false, saveUninitialized: false,
                  cookie: { httpOnly: true, sameSite: 'lax' } }));

function newGame() {
  return { secret: Math.floor(Math.random() * 100) + 1, attempts: 0, guesses: [], over: false };
}

function render(req, res, msg, msgClass, best) {
  const g = req.session.game;
  if (best === undefined) best = req.signedCookies.best;      // false if tampered, undefined if missing
  res.render('game', {
    partB: true, msg: msg, msgClass: msgClass, over: g.over, guesses: g.guesses,
    attemptsLeft: MAX_GUESSES - g.attempts, played: req.session.played || 0,
    best: parseInt(best) || null
  });
}

function endGame(req) {
  req.session.game.over = true;
  req.session.played = (req.session.played || 0) + 1;
}

app.get('/', function (req, res) {
  if (!req.session.game) req.session.game = newGame();
  render(req, res, null, '');
});

app.post('/guess', function (req, res) {
  if (!req.session.game) req.session.game = newGame();
  const g = req.session.game;
  if (g.over) return render(req, res, 'The game is over. Start a new one.', 'hint');
  const guess = Number(req.body.guess);
  if (!Number.isInteger(guess) || guess < 1 || guess > 100) {
    return render(req, res, 'Enter a whole number from 1 to 100.', 'hint');
  }
  g.attempts++;
  g.guesses.push(guess);
  if (guess === g.secret) {
    endGame(req);
    let best = parseInt(req.signedCookies.best) || null;
    if (!best || g.attempts < best) {                          // new best: set it AND show it now
      best = g.attempts;
      res.cookie('best', String(best), { httpOnly: true, sameSite: 'lax', signed: true,
                                         maxAge: 365 * 24 * 60 * 60 * 1000 });
    }
    return render(req, res, 'Correct! ' + g.secret + ' in ' + g.attempts + ' guess(es).', 'win', best);
  }
  if (g.attempts >= MAX_GUESSES) {
    endGame(req);
    return render(req, res, 'Out of guesses! The number was ' + g.secret + '.', 'lose');
  }
  render(req, res, guess + (guess < g.secret ? ' is too low.' : ' is too high.'), 'hint');
});

app.post('/give-up', function (req, res) {
  if (!req.session.game) req.session.game = newGame();
  if (!req.session.game.over) endGame(req);
  render(req, res, 'You gave up. The number was ' + req.session.game.secret + '.', 'lose');
});

app.post('/new', function (req, res) {
  req.session.game = newGame();
  res.redirect('/');
});

app.listen(3002, function () { console.log('Part B on http://localhost:3002'); });

/* Part A cheats again:
   (a) the secret is never sent to the browser: the only cookie is the session id.
   (b) attempts live on the server; nothing in the browser can change them.
   (c) same for the secret. Editing the signed "best" cookie breaks its signature, so
       req.signedCookies.best is false and the server ignores it.
   Restarting the server: sessions are in MemoryStore (RAM), so the current game and the
   games-played count are lost (a new game starts). The best score survives, because it
   is in the browser, and it still verifies because the secret is the same. */
