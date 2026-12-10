// =====================================================================
// Lab 10 Ex 1 - Virtual Pet Simulator (Express + EJS + MySQL)
//
//   GET  /                     all pets with their needs now
//   GET  /pets/new             adopt form
//   POST /pets                 adopt -> redirect to /pets/:id
//   GET  /pets/:id             visit: bars, mood, last 20 activities
//   GET  /api/pets/:id         JSON for the live bars (public/live.js)
//   POST /pets/:id/feed        hunger -30
//   POST /pets/:id/play        happiness +25, energy -15, hunger +10 (refused below 15 energy)
//   POST /pets/:id/rest        energy +35, hunger +5
//   POST /pets/:id/release     delete the pet (its activities go with it)
//
// Run:    mysql -u student -pstudent < schema.sql      (once)
//         DB_USER=student DB_PASS=student node app.js
// =====================================================================
const express = require('express');
const mysql = require('mysql2/promise');
const path = require('path');

const app = express();

const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: 'petsim'
});

const SPECIES = ['cat', 'dog', 'rabbit', 'fox'];
const EMOJI = { cat: '🐱', dog: '🐶', rabbit: '🐰', fox: '🦊' };

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));

// ---------- helpers ----------
function fmt(ms) { return new Date(Number(ms)).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; }

function clamp(v) { return Math.max(0, Math.min(100, v)); }

// the needs NOW = the saved needs + the whole minutes since updated_at
function current(pet) {
  const minutes = Math.floor((Date.now() - pet.updated_at) / 60000);
  return {
    hunger: clamp(pet.hunger + 2 * minutes),
    energy: clamp(pet.energy - minutes),
    happiness: clamp(pet.happiness - minutes)
  };
}

function mood(pet) {
  if (pet.hunger >= 70) return 'Hungry';
  if (pet.energy <= 20) return 'Exhausted';
  if (pet.happiness <= 30) return 'Sad';
  return 'Happy';
}

// every view can use these
app.locals.fmt = fmt;
app.locals.mood = mood;
app.locals.EMOJI = EMOJI;

// only what the USER sends: name and species
function validate(b) {
  const errors = [];
  const name = (b.name || '').trim();
  if (name.length < 1 || name.length > 40) errors.push('The name must be 1 to 40 characters.');
  if (!SPECIES.includes(b.species)) errors.push('Choose cat, dog, rabbit or fox.');
  return errors;
}

// the form values, in the same order as the columns in the INSERT
function values(b) {
  return [b.name.trim(), b.species];
}

// the pet of /pets/:id WITH ITS NEEDS NOW, or null after sending the 404 page
async function findItem(req, res) {
  if (!/^\d+$/.test(req.params.id)) { res.status(404).render('404'); return null; }
  const [rows] = await db.query('SELECT * FROM pets WHERE id = ?', [req.params.id]);
  if (rows.length === 0) { res.status(404).render('404'); return null; }
  const pet = rows[0];
  pet.updated_at = Number(pet.updated_at);          // BIGINT can come back as text
  return Object.assign(pet, current(pet));
}

function showForm(res, status, pet, errors) {
  res.status(status).render('form', { pet: pet, errors: errors, species: SPECIES });
}

// the pet page: needs, mood, the last 20 activities, and an optional error (refused Play)
async function showPet(res, status, pet, error) {
  const [activities] = await db.query(
    'SELECT action, created_at FROM activities WHERE pet_id = ? ORDER BY created_at DESC, id DESC LIMIT 20',
    [pet.id]);
  res.status(status).render('show', { pet: pet, activities: activities, error: error });
}

// saves the needs after an action, and writes the action into the history
async function saveAction(pet, label) {
  const now = Date.now();
  await db.query('UPDATE pets SET hunger = ?, energy = ?, happiness = ?, updated_at = ? WHERE id = ?',
    [clamp(pet.hunger), clamp(pet.energy), clamp(pet.happiness), now, pet.id]);
  await db.query('INSERT INTO activities (pet_id, action, created_at) VALUES (?, ?, ?)',
    [pet.id, label, now]);
}

// ---------- READ all ----------
app.get('/', async function (req, res) {
  const [pets] = await db.query('SELECT * FROM pets ORDER BY id DESC');
  pets.forEach(function (p) {
    p.updated_at = Number(p.updated_at);
    Object.assign(p, current(p));
  });
  res.render('index', { pets: pets });
});

// ---------- CREATE: adopt ----------
app.get('/pets/new', function (req, res) {
  showForm(res, 200, {}, []);
});

app.post('/pets', async function (req, res) {
  const errors = validate(req.body);
  if (errors.length > 0) return showForm(res, 400, req.body, errors);

  const now = Date.now();
  const [result] = await db.query(
    'INSERT INTO pets (name, species, updated_at) VALUES (?, ?, ?)',
    values(req.body).concat([now]));                 // hunger, energy, happiness: the table's DEFAULTs
  await db.query(
    'INSERT INTO activities (pet_id, action, created_at) VALUES (?, ?, ?)',
    [result.insertId, 'Adopted', now]);
  res.redirect('/pets/' + result.insertId);
});

// ---------- READ one: visit ----------
app.get('/pets/:id', async function (req, res) {
  const pet = await findItem(req, res);
  if (!pet) return;
  await showPet(res, 200, pet, null);
});

// ---------- JSON for the live bars ----------
app.get('/api/pets/:id', async function (req, res) {
  const [rows] = await db.query('SELECT * FROM pets WHERE id = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ error: 'Unknown pet' });
  rows[0].updated_at = Number(rows[0].updated_at);
  const now = current(rows[0]);
  res.json({ hunger: now.hunger, energy: now.energy, happiness: now.happiness, mood: mood(now) });
});

// ---------- UPDATE: feed / play / rest (find, guard, change, save, redirect) ----------
app.post('/pets/:id/feed', async function (req, res) {
  const pet = await findItem(req, res);
  if (!pet) return;
  pet.hunger -= 30;
  await saveAction(pet, 'Fed');
  res.redirect('/pets/' + pet.id);
});

app.post('/pets/:id/play', async function (req, res) {
  const pet = await findItem(req, res);
  if (!pet) return;
  if (pet.energy < 15) return showPet(res, 400, pet, pet.name + ' is too tired to play. Let it rest first.');
  pet.happiness += 25;
  pet.energy -= 15;
  pet.hunger += 10;
  await saveAction(pet, 'Played');
  res.redirect('/pets/' + pet.id);
});

app.post('/pets/:id/rest', async function (req, res) {
  const pet = await findItem(req, res);
  if (!pet) return;
  pet.energy += 35;
  pet.hunger += 5;
  await saveAction(pet, 'Rested');
  res.redirect('/pets/' + pet.id);
});

// ---------- DELETE: release ----------
app.post('/pets/:id/release', async function (req, res) {
  const pet = await findItem(req, res);
  if (!pet) return;
  await db.query('DELETE FROM pets WHERE id = ?', [pet.id]);   // ON DELETE CASCADE removes its activities
  res.redirect('/');
});

// ---------- 404: after ALL routes ----------
app.use(function (req, res) {
  res.status(404).render('404');
});

// ---------- check the database, THEN listen ----------
db.query('SELECT 1')
  .then(function () {
    app.listen(3000, function () { console.log('http://localhost:3000'); });
  })
  .catch(function (err) { console.error('MySQL connection failed:', err.message); });
