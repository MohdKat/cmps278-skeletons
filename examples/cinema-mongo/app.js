// =====================================================================
// CINEMA MOCK FINAL: model answer (Express + EJS + MongoDB + AJAX + a cookie)
// Built from labs/06-booking-mongo: the STEP numbers match its STEPS.md.
//
//   GET  /                               STEP 4  upcoming showings + the booking form (+ saved email)
//   GET  /api/showings/:id/seats         STEP 5  JSON: the seat plan of one showing   <- AJAX
//   POST /bookings                       STEP 7  validate, price on the SERVER, save, set the cookie
//   GET  /bookings/:id                   STEP 7  the confirmation
//   POST /email/forget                   STEP 3  "clear it"
//   GET  /admin ...                      STEP 8  staff CRUD on SHOWINGS, locked once booked
//
// Run:  npm install
//       MONGO_URL="your Atlas string, with a database name before the ?" node app.js
// =====================================================================
const express = require('express');
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();
const MONGO_URL = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/cinema';
const DAY = 24 * 60 * 60 * 1000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// =====================================================================
// STEP 1 - THE DATA. "Booking Seats" lives INSIDE the booking as an array.
// =====================================================================
const Showing = mongoose.model('Showing', new mongoose.Schema({
  title: String,
  hall: String,
  date: String,         // 'YYYY-MM-DD' (what <input type="date"> sends)
  time: String          // 'HH:MM'      (what <input type="time"> sends)
}));

const Booking = mongoose.model('Booking', new mongoose.Schema({
  showingId: String,    // the showing's _id
  email: String,
  children: Number,
  total: Number,
  seats: [String],      // ['C4', 'C5']
  createdAt: { type: Date, default: Date.now }
}));

async function seedIfEmpty() {
  if (await Showing.countDocuments({}) > 0) return;
  await Showing.create({ title: 'Old Movie', hall: 'Hall 1', date: '2026-12-09', time: '20:00' });        // past: hidden
  const fri = await Showing.create({ title: 'Cedar Story', hall: 'Hall 1', date: '2026-12-11', time: '21:00' });
  await Showing.create({ title: 'Night in Byblos', hall: 'Hall 2', date: '2026-12-14', time: '18:30' });
  await Booking.create({ showingId: String(fri._id), email: 'test@aub.edu.lb', children: 0, total: 20, seats: ['C4', 'C5'] });
  console.log('Seeded 3 showings and 1 booking');
}

// =====================================================================
// STEP 2 - THE RULES: one function per rule of the paper
// =====================================================================
function pad(n) { return String(n).padStart(2, '0'); }
function today() { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function nowTime() { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }

function isValidDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;              // rejects 2026-02-31
}
function isValidTime(s) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(s || ''); }

// "Showings that have already passed should not be listed"
function hasPassed(s) { return s.date + ' ' + s.time < today() + ' ' + nowTime(); }

// "On Fridays and Saturdays, every seat costs $2 more"
function isFriSat(dateStr) {
  const day = new Date(dateStr + 'T00:00:00').getDay();                 // 5 = Friday, 6 = Saturday
  return day === 5 || day === 6;
}

// "rows A to E with 8 seats per row"
const ROWS = ['A', 'B', 'C', 'D', 'E'];
const PER_ROW = 8;
function seatsFor() {
  const seats = [];
  ROWS.forEach(function (row) { for (let n = 1; n <= PER_ROW; n++) seats.push(row + n); });
  return seats;
}

// "rows A and B cost $6, rows C to E cost $8" (+ $2 on Fridays and Saturdays)
function seatPrice(dateStr, seat) {
  const base = (seat[0] === 'A' || seat[0] === 'B') ? 6 : 8;
  return isFriSat(dateStr) ? base + 2 : base;
}
const CHILD_DISCOUNT = 3;                                                 // "each child ticket is $3 cheaper"

// "seats already booked for that showing"
async function takenSeats(showingId) {
  const bookings = await Booking.find({ showingId: String(showingId) });
  const taken = new Set();
  bookings.forEach(function (b) { b.seats.forEach(function (s) { taken.add(s); }); });
  return taken;
}

function isValidId(id) { return mongoose.isValidObjectId(id); }
function asList(v) { return v === undefined ? [] : (Array.isArray(v) ? v : [v]); }    // one checkbox = a string, several = an array

// =====================================================================
// STEP 3 - THE COOKIE: the email of the last booking on this computer, 30 days
// =====================================================================
function savedEmail(req) {
  const e = req.cookies.email;
  return (typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) ? e : '';   // never trust a cookie
}

app.post('/email/forget', function (req, res) {
  res.clearCookie('email');
  res.redirect('/');
});

// =====================================================================
// STEP 4 - THE PUBLIC PAGE
// =====================================================================
async function upcomingShowings() {
  const list = await Showing.find({ date: { $gte: today() } }).sort({ date: 1, time: 1 });
  return list.filter(function (s) { return !hasPassed(s); });            // today's showings that already started
}

async function showHome(res, status, old, errors, req) {
  res.status(status).render('index', {
    showings: await upcomingShowings(),
    email: savedEmail(req),
    old: old,
    errors: errors
  });
}

app.get('/', async function (req, res) {
  await showHome(res, 200, {}, [], req);
});

// =====================================================================
// STEP 5 - THE JSON ROUTE: what only the server knows (which seats are taken)
// =====================================================================
app.get('/api/showings/:id/seats', async function (req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ error: 'No such showing' });
  const s = await Showing.findById(req.params.id);
  if (!s || hasPassed(s)) return res.status(404).json({ error: 'No such showing' });
  const taken = await takenSeats(s._id);
  res.json({
    showing: { id: s._id, title: s.title, hall: s.hall, date: s.date, time: s.time },
    childDiscount: CHILD_DISCOUNT,
    rows: ROWS.map(function (row) {
      const seats = [];
      for (let n = 1; n <= PER_ROW; n++) {
        const seat = row + n;
        seats.push({ seat: seat, price: seatPrice(s.date, seat), available: !taken.has(seat) });
      }
      return { row: row, seats: seats };
    })
  });
});

// STEP 6 is in public/booking.js

// =====================================================================
// STEP 7 - SAVE A BOOKING: check EVERYTHING again on the server
// =====================================================================
app.post('/bookings', async function (req, res) {
  const old = {
    showingId: req.body.showingId || '',
    email: (req.body.email || '').trim(),
    children: req.body.children || '0'
  };
  const seats = asList(req.body.seats);
  const errors = [];

  let showing = null;
  if (isValidId(old.showingId)) showing = await Showing.findById(old.showingId);
  if (!showing || hasPassed(showing)) errors.push('Choose one of the upcoming showings.');

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(old.email)) errors.push('Enter a valid email.');

  const all = seatsFor();
  if (seats.length === 0) errors.push('Choose at least one seat.');
  if (seats.some(function (s) { return !all.includes(s); }) || new Set(seats).size !== seats.length) errors.push('Invalid seat choice.');
  if (showing && seats.length > 0) {
    const taken = await takenSeats(showing._id);
    const clash = seats.filter(function (s) { return taken.has(s); });
    if (clash.length > 0) errors.push('Already booked: ' + clash.join(', ') + '. Please choose other seats.');
  }

  const children = Number(old.children);
  if (!Number.isInteger(children) || children < 0) errors.push('The number of children must be 0 or more.');
  else if (children > seats.length) errors.push('There cannot be more children than selected seats.');

  if (errors.length > 0) return showHome(res, 400, old, errors, req);

  // the price is computed HERE, never taken from the browser
  let total = 0;
  seats.forEach(function (s) { total += seatPrice(showing.date, s); });
  total -= CHILD_DISCOUNT * children;

  const b = await Booking.create({ showingId: String(showing._id), email: old.email, children: children, total: total, seats: seats });
  res.cookie('email', old.email, { maxAge: 30 * DAY, httpOnly: true, sameSite: 'lax' });    // STEP 3: before the redirect
  res.redirect('/bookings/' + b._id);
});

app.get('/bookings/:id', async function (req, res) {
  if (!isValidId(req.params.id)) return res.status(404).render('404');
  const b = await Booking.findById(req.params.id);
  if (!b) return res.status(404).render('404');
  const s = await Showing.findById(b.showingId);
  res.render('confirmation', { b: b, s: s });
});

// =====================================================================
// STEP 8 - STAFF CRUD ON SHOWINGS (labs/01), locked once a showing has bookings
// =====================================================================
async function hasBookings(s) { return (await Booking.countDocuments({ showingId: String(s._id) })) > 0; }

async function findShowing(req, res) {
  if (!isValidId(req.params.id)) { res.status(404).render('404'); return null; }
  const s = await Showing.findById(req.params.id);
  if (!s) { res.status(404).render('404'); return null; }
  return s;
}

function fields(body) {
  return { title: (body.title || '').trim(), hall: (body.hall || '').trim(), date: body.date || '', time: body.time || '' };
}

function validate(f) {
  const errors = {};
  if (f.title === '') errors.title = 'The title is required.';
  if (f.hall === '') errors.hall = 'The hall is required.';
  if (!isValidDate(f.date)) errors.date = 'Choose a valid date.';
  if (!isValidTime(f.time)) errors.time = 'Choose a valid time (HH:MM).';
  return errors;
}

function showForm(res, status, values, errors, editing, locked) {
  res.status(status).render('admin/form', { values: values, errors: errors, editing: editing, locked: locked });
}

async function showDetails(res, status, s, error) {
  const bookings = await Booking.find({ showingId: String(s._id) }).sort({ createdAt: 1 });
  res.status(status).render('admin/show', { s: s, bookings: bookings, error: error });
}

// list
app.get('/admin', async function (req, res) {
  const list = await Showing.find({}).sort({ date: 1, time: 1 });
  const counts = {};
  for (const s of list) counts[s._id] = await Booking.countDocuments({ showingId: String(s._id) });
  res.render('admin/list', { list: list, counts: counts, message: req.query.msg || '' });
});

// create
app.get('/admin/showings/new', function (req, res) {
  showForm(res, 200, { title: '', hall: '', date: today(), time: '20:00' }, {}, null, false);
});

app.post('/admin/showings', async function (req, res) {
  const f = fields(req.body);
  const errors = validate(f);
  if (Object.keys(errors).length > 0) return showForm(res, 400, f, errors, null, false);
  const s = await Showing.create(f);
  res.redirect('/admin/showings/' + s._id);
});

// details + its bookings
app.get('/admin/showings/:id', async function (req, res) {
  const s = await findShowing(req, res);
  if (!s) return;
  await showDetails(res, 200, s, '');
});

// edit
app.get('/admin/showings/:id/edit', async function (req, res) {
  const s = await findShowing(req, res);
  if (!s) return;
  showForm(res, 200, s, {}, s, await hasBookings(s));
});

app.post('/admin/showings/:id/edit', async function (req, res) {
  const s = await findShowing(req, res);
  if (!s) return;
  const locked = await hasBookings(s);
  const f = fields(req.body);
  if (locked) {
    // disabled inputs are not sent, so a missing value means "unchanged"
    f.hall = req.body.hall === undefined ? s.hall : f.hall;
    f.date = req.body.date === undefined ? s.date : f.date;
    f.time = req.body.time === undefined ? s.time : f.time;
    if (f.hall !== s.hall || f.date !== s.date || f.time !== s.time) {
      return showForm(res, 403, f, { locked: 'This showing has bookings: only its title can be changed.' }, s, true);
    }
  }
  const errors = validate(f);
  if (Object.keys(errors).length > 0) return showForm(res, 400, f, errors, s, locked);
  s.title = f.title; s.hall = f.hall; s.date = f.date; s.time = f.time;
  await s.save();
  res.redirect('/admin/showings/' + s._id);
});

// delete
app.post('/admin/showings/:id/delete', async function (req, res) {
  const s = await findShowing(req, res);
  if (!s) return;
  if (await hasBookings(s)) return showDetails(res, 403, s, 'This showing has bookings, so it cannot be deleted.');
  await Showing.findByIdAndDelete(s._id);
  res.redirect('/admin?msg=' + encodeURIComponent('Showing "' + s.title + '" deleted.'));
});

// =====================================================================
// STEP 9 - 404, connect, listen
// =====================================================================
app.use(function (req, res) { res.status(404).render('404'); });

mongoose.connect(MONGO_URL)
  .then(seedIfEmpty)
  .then(function () { app.listen(3000, function () { console.log('http://localhost:3000'); }); })
  .catch(function (err) { console.error('Could not connect to MongoDB:', err.message); });
