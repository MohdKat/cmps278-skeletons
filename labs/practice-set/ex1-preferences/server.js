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
const YEAR = 365 * 24 * 60 * 60 * 1000;
const DAYS30 = 30 * 24 * 60 * 60 * 1000;

const ALLOWED = {
  theme: ['light', 'dark'],
  size: ['small', 'medium', 'large'],
  lang: ['en', 'fr', 'ar']
};
const DEFAULTS = { theme: 'light', size: 'medium', lang: 'en' };
const GREETINGS = { en: 'Welcome', fr: 'Bienvenue', ar: 'Ahlan wa sahlan' };

// never trust a cookie: unknown value -> default
function prefs(req) {
  const p = {};
  for (const key in DEFAULTS) {
    p[key] = ALLOWED[key].includes(req.cookies[key]) ? req.cookies[key] : DEFAULTS[key];
  }
  return p;
}

app.get('/', function (req, res) {
  const p = prefs(req);
  const visits = (parseInt(req.cookies.visits) || 0) + 1;
  const lastVisit = req.cookies.lastVisit;            // the PREVIOUS visit (undefined the first time)
  res.cookie('visits', String(visits), { ...OPTS, maxAge: YEAR });
  res.cookie('lastVisit', new Date().toLocaleString('en-GB'), { ...OPTS, maxAge: YEAR });
  res.render('home', { p: p, greeting: GREETINGS[p.lang], visits: visits, lastVisit: lastVisit });
});

app.get('/settings', function (req, res) {
  res.render('settings', { p: prefs(req), error: false, showTip: !req.cookies.tipDismissed, remember: 'session' });
});

app.post('/settings', function (req, res) {
  const b = req.body;
  const ok = ALLOWED.theme.includes(b.theme) && ALLOWED.size.includes(b.size) &&
             ALLOWED.lang.includes(b.lang) && (b.remember === 'session' || b.remember === '30days');
  if (!ok) {
    const p = prefs(req);
    return res.render('settings', { p: p, error: true, showTip: !req.cookies.tipDismissed, remember: 'session' });
  }
  // 'session' -> no maxAge (deleted when the browser closes); '30days' -> persistent
  const opts = b.remember === '30days' ? { ...OPTS, maxAge: DAYS30 } : OPTS;
  res.cookie('theme', b.theme, opts);
  res.cookie('size', b.size, opts);
  res.cookie('lang', b.lang, opts);
  res.redirect('/');
});

app.post('/settings/reset', function (req, res) {
  res.clearCookie('theme', OPTS);
  res.clearCookie('size', OPTS);
  res.clearCookie('lang', OPTS);                     // visits and lastVisit stay
  res.redirect('/settings');
});

app.post('/settings/dismiss-tip', function (req, res) {
  res.cookie('tipDismissed', '1', { ...OPTS, maxAge: YEAR, path: '/settings' });   // sent to /settings only
  res.redirect('/settings');
});

app.listen(3000, function () { console.log('Ex 1 on http://localhost:3000'); });
