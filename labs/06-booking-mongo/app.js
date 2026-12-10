// =====================================================================
// 06 - BOOKING SKELETON (Express + EJS + MongoDB + AJAX + a cookie)
//
// Solves exams of this shape: "pick a place (on a map) -> AJAX loads what can be
// booked there -> choose some -> quantity -> price -> confirm -> save; welcome the
// visitor back; staff do CRUD on the bookings, but past ones are locked".
// Worked example: the Padel paper (CMPS 278 final, Spring 2024/2025).
//
// Read STEPS.md first. Every section below is marked STEP n, matching it.
// Lines you change for another exam are marked VARIABLE.
//
//   GET  /                              STEP 4  the public page (name, welcome back, map, booking form)
//   GET  /api/areas                     STEP 5  JSON: every place, for the map          <- AJAX
//   GET  /api/areas/:id/slots?date=     STEP 5  JSON: what can be booked there that day <- AJAX
//   POST /reservations                  STEP 7  validate, price on the SERVER, save, set the cookie
//   GET  /reservations/:id              STEP 7  the confirmation
//   POST /name/forget                   STEP 3  "Not you?"
//   GET  /admin, /admin/reservations/:id (+ /edit, /delete)   STEP 8  staff CRUD, past ones locked
//
// Run:  npm install
//       MONGO_URL="your Atlas string, with a database name before the ?" node app.js
// =====================================================================
const express = require('express');
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();
const MONGO_URL = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/booking';
const YEAR = 365 * 24 * 60 * 60 * 1000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// =====================================================================
// STEP 1 - THE DATA: two collections, the "details" live INSIDE their parent
// VARIABLE: the names and fields. The exam's tables map like this:
//   "Place" + "Place's units"            -> Area        (courts = the units)
//   "Booking main" + "Booking details"   -> Reservation (slots = the details)
//   e.g. cinema: Area = hall, courts = screens, slots = seats
// =====================================================================
const Area = mongoose.model('Area', new mongoose.Schema({
  areaId: Number,               // the "ID (int)" of the spec
  location: String,             // what is shown on the map and in the lists
  lat: Number,                  // the map marker
  lng: Number,
  courts: [Number]              // VARIABLE: the bookable units of this place
}));

const Reservation = mongoose.model('Reservation', new mongoose.Schema({
  clientName: String,
  date: String,                 // "2026-12-11": what <input type="date"> sends, no time-zone trouble
  persons: Number,              // VARIABLE: the quantity the price is multiplied by
  total: Number,                // computed by the SERVER (STEP 7), never taken from the browser
  slots: [{ courtId: Number, location: String, time: String }],   // VARIABLE: what was booked
  createdAt: { type: Date, default: Date.now }
}));

// STEP 1 (cont.) - seed the places the first time. VARIABLE: the data of your exam
async function seedIfEmpty() {
  if (await Area.countDocuments({}) > 0) return;
  const areas = [
    { areaId: 1, location: 'Beirut - Hamra',    lat: 33.8959, lng: 35.4784, courts: [1] },
    { areaId: 2, location: 'Jounieh - Kaslik',  lat: 33.9800, lng: 35.6178, courts: [2] },
    { areaId: 3, location: 'Byblos - Old Port', lat: 34.1210, lng: 35.6440, courts: [3] },
    { areaId: 4, location: 'Tripoli - El Mina', lat: 34.4500, lng: 35.8160, courts: [4] }
  ];
  for (const a of areas) await Area.create(a);
  console.log('Seeded 4 play areas');
}

// =====================================================================
// STEP 2 - THE RULES: what can be booked, and what it costs
// VARIABLE: this whole step is the exam's business logic. Keep the function NAMES,
// change their bodies: scheduleFor = the list of bookable options on a date,
// slotPrice = the price of ONE option for ONE person.
// =====================================================================

// "2026-12-11" for today, in the server's time zone
function today() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function isValidDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;      // rejects 2026-02-31
}

function isWeekend(dateStr) {
  const day = new Date(dateStr + 'T00:00:00').getDay();      // 0 = Sunday, 6 = Saturday
  return day === 0 || day === 6;
}

// VARIABLE: every 30-minute slot of that day: 09:00-21:00 on weekdays, 09:00-01:00 on weekends
// (minutes after midnight are counted past 24:00, so 00:30 on a weekend night is 24:30)
function scheduleFor(dateStr) {
  const slots = [];
  const end = isWeekend(dateStr) ? 25 * 60 : 21 * 60;
  for (let m = 9 * 60; m < end; m += 30) {
    slots.push({ time: String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), minutes: m });
  }
  return slots;
}

// VARIABLE: the price table of the spec (here per person per HOUR)
function hourlyRate(dateStr, time) {
  const h = parseInt(time, 10);
  if (!isWeekend(dateStr)) return h < 16 ? 8 : 12;         // 9AM-4PM $8, 4PM-9PM $12
  return (h >= 9 && h < 16) ? 12 : 15;                      // 9AM-4PM $12, 4PM-1AM $15
}

// VARIABLE: the price of ONE option for ONE person (a slot is 30 minutes = half an hour)
function slotPrice(dateStr, time) {
  return hourlyRate(dateStr, time) / 2;
}

// a slot of today that has already started can no longer be booked
function hasStarted(dateStr, minutes) {
  if (dateStr !== today()) return false;
  const now = new Date();
  return minutes < now.getHours() * 60 + now.getMinutes();
}

// every "courtId|time" already booked on that date (the availability check)
async function takenOn(dateStr) {
  const reservations = await Reservation.find({ date: dateStr });
  const taken = new Set();
  reservations.forEach(function (r) {
    r.slots.forEach(function (s) { taken.add(s.courtId + '|' + s.time); });
  });
  return taken;
}

// =====================================================================
// STEP 3 - THE COOKIE: "welcome the user back if a booking was made on this computer"
// Fixed: set it in STEP 7 after a booking, read it here, clear it with "Not you?".
// =====================================================================
function rememberedName(req) {
  const name = req.cookies.clientName;
  return typeof name === 'string' && /^[A-Za-z][A-Za-z .'-]{1,59}$/.test(name) ? name : '';   // never trust a cookie
}

app.post('/name/forget', function (req, res) {
  res.clearCookie('clientName');
  res.redirect('/');
});

// =====================================================================
// STEP 4 - THE PUBLIC PAGE (views/index.ejs + public/booking.js)
// Fixed: the page is ONE form. booking.js fills it in with AJAX (STEP 6).
// =====================================================================
app.get('/', function (req, res) {
  const name = rememberedName(req);
  res.render('index', { name: name, welcome: name !== '', today: today(), errors: [], old: {} });
});

// =====================================================================
// STEP 5 - THE JSON ROUTES (AJAX): the server only sends DATA; booking.js builds the HTML
// VARIABLE: the fields in the JSON. Keep the shape { area, courts: [{ courtId, slots: [{ time, price, available }] }] }
// =====================================================================
app.get('/api/areas', async function (req, res) {
  const areas = await Area.find({}).sort({ areaId: 1 });
  res.json(areas.map(function (a) { return { id: a.areaId, location: a.location, lat: a.lat, lng: a.lng }; }));
});

app.get('/api/areas/:id/slots', async function (req, res) {
  const date = req.query.date;
  if (!isValidDate(date) || date < today()) return res.status(400).json({ error: 'Choose a date from today on.' });
  const area = await Area.findOne({ areaId: Number(req.params.id) });
  if (!area) return res.status(404).json({ error: 'Unknown play area.' });
  const taken = await takenOn(date);
  res.json({
    area: { id: area.areaId, location: area.location },
    date: date,
    weekend: isWeekend(date),
    courts: area.courts.map(function (courtId) {
      return {
        courtId: courtId,
        slots: scheduleFor(date).map(function (s) {
          return {
            time: s.time,
            price: slotPrice(date, s.time),
            available: !taken.has(courtId + '|' + s.time) && !hasStarted(date, s.minutes)   // shown, but not bookable
          };
        })
      };
    })
  });
});

// =====================================================================
// STEP 6 - THE BROWSER SIDE: public/booking.js (map, fetch, checkboxes, total)
// (nothing in this file: see booking.js, sections STEP 6a to 6d)
// =====================================================================

// =====================================================================
// STEP 7 - SAVE A BOOKING: check EVERYTHING again on the server, compute the price, save
// Fixed: the browser can be tampered with, so never trust its prices or "available" flags.
// VARIABLE: the form fields (name, date, persons, slots) and their rules.
// =====================================================================
app.post('/reservations', async function (req, res) {
  const b = req.body;
  const name = (b.name || '').trim();
  const date = b.date;
  const persons = Number(b.persons);
  const picked = [].concat(b.slots || []);      // one ticked checkbox = a string, several = an array
  const errors = [];

  if (!/^[A-Za-z][A-Za-z .'-]{1,59}$/.test(name)) errors.push('Enter your full name (2 to 60 letters).');
  if (!isValidDate(date) || date < today()) errors.push('Choose a date from today on.');
  if (!Number.isInteger(persons) || persons < 1 || persons > 8) errors.push('The number of persons must be a whole number from 1 to 8.');
  if (picked.length === 0) errors.push('Choose at least one time slot.');

  // every picked option must exist on that date, on a real unit, and still be free
  const chosen = [];
  if (errors.length === 0) {
    const schedule = scheduleFor(date);
    const areas = await Area.find({});
    const courtArea = {};                                       // courtId -> location
    areas.forEach(function (a) { a.courts.forEach(function (c) { courtArea[c] = a.location; }); });
    const taken = await takenOn(date);
    for (const p of new Set(picked)) {
      const parts = String(p).split('|');                       // the checkbox value: "courtId|time"
      const courtId = Number(parts[0]);
      const slot = schedule.find(function (s) { return s.time === parts[1]; });
      if (!courtArea[courtId] || !slot) { errors.push('One of the chosen slots does not exist.'); break; }
      if (taken.has(courtId + '|' + slot.time) || hasStarted(date, slot.minutes)) {
        errors.push('The slot ' + slot.time + ' on court ' + courtId + ' is no longer available.'); break;
      }
      chosen.push({ courtId: courtId, location: courtArea[courtId], time: slot.time });
    }
  }

  if (errors.length > 0) {
    return res.status(400).render('index', { name: rememberedName(req), welcome: rememberedName(req) !== '',
      today: today(), errors: errors, old: { name: name, date: date, persons: b.persons } });
  }

  let perPerson = 0;
  chosen.forEach(function (c) { perPerson += slotPrice(date, c.time); });   // the price, on the SERVER

  const r = await Reservation.create({
    clientName: name, date: date, persons: persons, total: perPerson * persons, slots: chosen
  });

  res.cookie('clientName', name, { maxAge: YEAR, httpOnly: true, sameSite: 'lax' });   // STEP 3
  res.redirect('/reservations/' + r._id);
});

app.get('/reservations/:id', async function (req, res) {
  const r = await findReservation(req, res);
  if (!r) return;
  res.render('confirmation', { r: r });
});

// =====================================================================
// STEP 8 - STAFF CRUD at /admin (no login, as the spec says), PAST BOOKINGS LOCKED
// Fixed: this is labs/01's CRUD. Create = the public page.
// VARIABLE: which fields staff may edit (here name + persons, and the total is recalculated).
// =====================================================================
function isPast(r) { return r.date < today(); }        // "YYYY-MM-DD" strings compare correctly
app.locals.isPast = isPast;                             // the views use it too

function isValidId(id) { return /^[0-9a-f]{24}$/i.test(id); }

async function findReservation(req, res) {
  if (!isValidId(req.params.id)) { res.status(404).render('404'); return null; }
  const r = await Reservation.findById(req.params.id);
  if (!r) { res.status(404).render('404'); return null; }
  return r;
}

app.get('/admin', async function (req, res) {
  const list = await Reservation.find({}).sort({ date: -1, createdAt: -1 });
  res.render('admin/list', { list: list, message: req.query.msg || '' });
});

app.get('/admin/reservations/:id', async function (req, res) {
  const r = await findReservation(req, res);
  if (!r) return;
  res.render('admin/show', { r: r, error: null });
});

app.get('/admin/reservations/:id/edit', async function (req, res) {
  const r = await findReservation(req, res);
  if (!r) return;
  if (isPast(r)) return res.status(403).render('admin/show', { r: r, error: 'A past reservation cannot be changed.' });
  res.render('admin/edit', { r: r, errors: [], old: { clientName: r.clientName, persons: r.persons } });
});

app.post('/admin/reservations/:id/edit', async function (req, res) {
  const r = await findReservation(req, res);
  if (!r) return;
  if (isPast(r)) return res.status(403).render('admin/show', { r: r, error: 'A past reservation cannot be changed.' });

  const name = (req.body.clientName || '').trim();
  const persons = Number(req.body.persons);
  const errors = [];
  if (!/^[A-Za-z][A-Za-z .'-]{1,59}$/.test(name)) errors.push('The name must be 2 to 60 letters.');
  if (!Number.isInteger(persons) || persons < 1 || persons > 8) errors.push('Persons must be a whole number from 1 to 8.');
  if (errors.length > 0) {
    return res.status(400).render('admin/edit', { r: r, errors: errors, old: { clientName: name, persons: req.body.persons } });
  }

  let perPerson = 0;
  r.slots.forEach(function (s) { perPerson += slotPrice(r.date, s.time); });
  r.clientName = name;
  r.persons = persons;
  r.total = perPerson * persons;
  await r.save();
  res.redirect('/admin/reservations/' + r._id);
});

app.post('/admin/reservations/:id/delete', async function (req, res) {
  const r = await findReservation(req, res);
  if (!r) return;
  if (isPast(r)) return res.status(403).render('admin/show', { r: r, error: 'A past reservation cannot be deleted.' });
  await Reservation.findByIdAndDelete(r._id);        // its slots go with it: they live inside it
  res.redirect('/admin?msg=' + encodeURIComponent('Reservation deleted.'));
});

// =====================================================================
// STEP 9 - 404, connect, listen (fixed)
// =====================================================================
app.use(function (req, res) { res.status(404).render('404'); });

mongoose.connect(MONGO_URL)
  .then(seedIfEmpty)
  .then(function () { app.listen(3000, function () { console.log('http://localhost:3000'); }); })
  .catch(function (err) { console.error('MongoDB connection failed:', err.message); });
