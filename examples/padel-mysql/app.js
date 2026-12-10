// =====================================================================
// Padel reservations - Express + EJS + MySQL (CMPS 278 final, Spring 2024/2025)
//
// FRONTEND (60 pts)
//   GET  /                              name + welcome back, map of the play areas, booking form
//   GET  /api/areas                     JSON: every play area (for the map)            <- AJAX
//   GET  /api/areas/:id/slots?date=     JSON: its courts and every slot, available or  <- AJAX
//   POST /reservations                  validate, price on the SERVER, save, remember the name
//   GET  /reservations/:id              the confirmation
//   POST /name/forget                   "Not you?": forget the remembered name
// BACKEND (40 pts, no login)
//   GET  /admin                         every reservation
//   GET  /admin/reservations/:id        one reservation
//   GET  /admin/reservations/:id/edit   edit name and number of persons (not if past)
//   POST /admin/reservations/:id/edit
//   POST /admin/reservations/:id/delete (not if past)
//   Create = the booking page (/)
//
// Run:  mysql -u student -pstudent < schema.sql
//       DB_USER=student DB_PASS=student node app.js
// =====================================================================
const express = require('express');
const mysql = require('mysql2/promise');
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();

const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: 'padel',
  dateStrings: true          // DATE columns come back as "2026-12-11", not as Date objects
});

const YEAR = 365 * 24 * 60 * 60 * 1000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ---------- dates and the schedule ----------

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
  const day = new Date(dateStr + 'T00:00:00').getDay();   // 0 = Sunday, 6 = Saturday
  return day === 0 || day === 6;
}

// every 30-minute slot of that day: 09:00 to 21:00 on weekdays, 09:00 to 01:00 on weekends
// (minutes after midnight are counted past 24:00, so 00:30 on a weekend night is 24:30)
function scheduleFor(dateStr) {
  const slots = [];
  const end = isWeekend(dateStr) ? 25 * 60 : 21 * 60;
  for (let m = 9 * 60; m < end; m += 30) {
    slots.push({ time: String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), minutes: m });
  }
  return slots;
}

// price per person per HOUR at that time
function hourlyRate(dateStr, time) {
  const h = parseInt(time, 10);
  if (!isWeekend(dateStr)) return h < 16 ? 8 : 12;         // 9AM-4PM $8, 4PM-9PM $12
  return (h >= 9 && h < 16) ? 12 : 15;                      // 9AM-4PM $12, 4PM-1AM $15
}

// one slot is 30 minutes, so it costs half the hourly rate, per person
function slotPrice(dateStr, time) {
  return hourlyRate(dateStr, time) / 2;
}

// a slot of today that has already started can no longer be reserved
function hasStarted(dateStr, minutes) {
  if (dateStr !== today()) return false;
  const now = new Date();
  return minutes < now.getHours() * 60 + now.getMinutes();
}

// ---------- the remembered name (a cookie, so "this computer") ----------
function rememberedName(req) {
  const name = req.cookies.clientName;
  return typeof name === 'string' && /^[A-Za-z][A-Za-z .'-]{1,59}$/.test(name) ? name : '';
}

// ---------- reading the data ----------

// the courts of an area, with every slot of that date: time, price, available
async function areaSlots(areaId, dateStr) {
  const [courts] = await db.query('SELECT court_id FROM area_courts WHERE area_id = ? ORDER BY court_id', [areaId]);
  if (courts.length === 0) return [];
  const ids = courts.map(function (c) { return c.court_id; });
  // the reserved slots: the date is on the MAIN reservation, the court and slot on the DETAILS
  const [taken] = await db.query(
    'SELECT d.court_id, d.slot FROM reservation_details d JOIN reservations r ON r.id = d.reservation_id ' +
    'WHERE r.reservation_date = ? AND d.court_id IN (?)', [dateStr, ids]);
  const takenSet = new Set(taken.map(function (t) { return t.court_id + '|' + t.slot; }));
  return courts.map(function (c) {
    return {
      courtId: c.court_id,
      slots: scheduleFor(dateStr).map(function (s) {
        return {
          time: s.time,
          price: slotPrice(dateStr, s.time),
          available: !takenSet.has(c.court_id + '|' + s.time) && !hasStarted(dateStr, s.minutes)
        };
      })
    };
  });
}

// a reservation with its details, or null
async function findReservation(id) {
  if (!/^\d+$/.test(String(id))) return null;
  const [rows] = await db.query('SELECT * FROM reservations WHERE id = ?', [id]);
  if (rows.length === 0) return null;
  const r = rows[0];
  const [details] = await db.query(
    'SELECT d.court_id, d.slot, a.location FROM reservation_details d ' +
    'JOIN area_courts c ON c.court_id = d.court_id JOIN play_areas a ON a.id = c.area_id ' +
    'WHERE d.reservation_id = ? ORDER BY d.court_id, d.slot', [r.id]);
  r.details = details;
  r.past = r.reservation_date < today();          // "YYYY-MM-DD" strings compare correctly
  return r;
}

function notFound(res) { res.status(404).render('404'); }

// ---------- FRONTEND ----------

app.get('/', function (req, res) {
  const name = rememberedName(req);
  res.render('index', { name: name, welcome: name !== '', today: today(), errors: [], old: {} });
});

app.post('/name/forget', function (req, res) {
  res.clearCookie('clientName');
  res.redirect('/');
});

// AJAX: every play area, for the map
app.get('/api/areas', async function (req, res) {
  const [areas] = await db.query('SELECT id, location, lat, lng FROM play_areas ORDER BY id');
  res.json(areas);
});

// AJAX: the courts of one area and their slots on a date
app.get('/api/areas/:id/slots', async function (req, res) {
  const date = req.query.date;
  if (!isValidDate(date) || date < today()) return res.status(400).json({ error: 'Choose a date from today on.' });
  const [areas] = await db.query('SELECT id, location FROM play_areas WHERE id = ?', [req.params.id]);
  if (areas.length === 0) return res.status(404).json({ error: 'Unknown play area.' });
  res.json({
    area: areas[0],
    date: date,
    weekend: isWeekend(date),
    courts: await areaSlots(areas[0].id, date)
  });
});

app.post('/reservations', async function (req, res) {
  const b = req.body;
  const name = (b.name || '').trim();
  const date = b.date;
  const persons = Number(b.persons);
  // a single ticked checkbox arrives as a string, several as an array
  const picked = [].concat(b.slots || []);
  const errors = [];

  if (!/^[A-Za-z][A-Za-z .'-]{1,59}$/.test(name)) errors.push('Enter your full name (2 to 60 letters).');
  if (!isValidDate(date) || date < today()) errors.push('Choose a date from today on.');
  if (!Number.isInteger(persons) || persons < 1 || persons > 8) errors.push('The number of persons must be a whole number from 1 to 8.');
  if (picked.length === 0) errors.push('Choose at least one time slot.');

  // every picked slot must exist in that day's schedule, on a real court, and still be free
  let chosen = [];
  if (errors.length === 0) {
    const schedule = scheduleFor(date);
    const [courts] = await db.query('SELECT court_id FROM area_courts');
    const courtIds = courts.map(function (c) { return c.court_id; });
    const [taken] = await db.query(
      'SELECT d.court_id, d.slot FROM reservation_details d JOIN reservations r ON r.id = d.reservation_id WHERE r.reservation_date = ?',
      [date]);
    const takenSet = new Set(taken.map(function (t) { return t.court_id + '|' + t.slot; }));
    for (const p of new Set(picked)) {
      const parts = String(p).split('|');
      const courtId = Number(parts[0]);
      const slot = schedule.find(function (s) { return s.time === parts[1]; });
      if (!courtIds.includes(courtId) || !slot) { errors.push('One of the chosen slots does not exist.'); break; }
      if (takenSet.has(courtId + '|' + slot.time) || hasStarted(date, slot.minutes)) {
        errors.push('The slot ' + slot.time + ' on court ' + courtId + ' is no longer available.'); break;
      }
      chosen.push({ courtId: courtId, time: slot.time });
    }
  }

  if (errors.length > 0) {
    return res.status(400).render('index', { name: rememberedName(req), welcome: rememberedName(req) !== '',
      today: today(), errors: errors, old: { name: name, date: date, persons: b.persons } });
  }

  // the price is computed HERE, never taken from the browser
  let perPerson = 0;
  chosen.forEach(function (c) { perPerson += slotPrice(date, c.time); });
  const total = perPerson * persons;

  const [result] = await db.query(
    'INSERT INTO reservations (client_name, reservation_date, persons, total) VALUES (?, ?, ?, ?)',
    [name, date, persons, total]);
  for (const c of chosen) {
    await db.query('INSERT INTO reservation_details (reservation_id, court_id, slot) VALUES (?, ?, ?)',
      [result.insertId, c.courtId, c.time]);
  }

  // "welcome the user on the next visit, if a reservation was made using this computer"
  res.cookie('clientName', name, { maxAge: YEAR, httpOnly: true, sameSite: 'lax' });
  res.redirect('/reservations/' + result.insertId);
});

app.get('/reservations/:id', async function (req, res) {
  const r = await findReservation(req.params.id);
  if (!r) return notFound(res);
  res.render('confirmation', { r: r });
});

// ---------- BACKEND (no authentication, as the spec says) ----------

app.get('/admin', async function (req, res) {
  const [rows] = await db.query('SELECT id FROM reservations ORDER BY reservation_date DESC, id DESC');
  const list = [];
  for (const row of rows) list.push(await findReservation(row.id));
  res.render('admin/list', { list: list, message: req.query.msg || '' });
});

app.get('/admin/reservations/:id', async function (req, res) {
  const r = await findReservation(req.params.id);
  if (!r) return notFound(res);
  res.render('admin/show', { r: r, error: null });
});

app.get('/admin/reservations/:id/edit', async function (req, res) {
  const r = await findReservation(req.params.id);
  if (!r) return notFound(res);
  if (r.past) return res.status(403).render('admin/show', { r: r, error: 'A past reservation cannot be changed.' });
  res.render('admin/edit', { r: r, errors: [], old: { client_name: r.client_name, persons: r.persons } });
});

app.post('/admin/reservations/:id/edit', async function (req, res) {
  const r = await findReservation(req.params.id);
  if (!r) return notFound(res);
  if (r.past) return res.status(403).render('admin/show', { r: r, error: 'A past reservation cannot be changed.' });

  const name = (req.body.client_name || '').trim();
  const persons = Number(req.body.persons);
  const errors = [];
  if (!/^[A-Za-z][A-Za-z .'-]{1,59}$/.test(name)) errors.push('The name must be 2 to 60 letters.');
  if (!Number.isInteger(persons) || persons < 1 || persons > 8) errors.push('Persons must be a whole number from 1 to 8.');
  if (errors.length > 0) {
    return res.status(400).render('admin/edit', { r: r, errors: errors, old: { client_name: name, persons: req.body.persons } });
  }

  let perPerson = 0;
  r.details.forEach(function (d) { perPerson += slotPrice(r.reservation_date, d.slot); });
  await db.query('UPDATE reservations SET client_name = ?, persons = ?, total = ? WHERE id = ?',
    [name, persons, perPerson * persons, r.id]);
  res.redirect('/admin/reservations/' + r.id);
});

app.post('/admin/reservations/:id/delete', async function (req, res) {
  const r = await findReservation(req.params.id);
  if (!r) return notFound(res);
  if (r.past) return res.status(403).render('admin/show', { r: r, error: 'A past reservation cannot be deleted.' });
  await db.query('DELETE FROM reservations WHERE id = ?', [r.id]);   // its details go too (ON DELETE CASCADE)
  res.redirect('/admin?msg=' + encodeURIComponent('Reservation ' + r.id + ' deleted.'));
});

app.use(function (req, res) { notFound(res); });

db.query('SELECT 1')
  .then(function () { app.listen(3000, function () { console.log('http://localhost:3000'); }); })
  .catch(function (err) { console.error('MySQL connection failed:', err.message); });
