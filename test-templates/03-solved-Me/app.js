// =====================================================================
// TEST TEMPLATE 03 - CRUD WITH MYSQL: the setup is done, the ROUTES are yours.
//
// Done for you: requires, the database pool, every helper, the 404 page and
//               the connection check. Load schema.sql once first.
// Each route below is declared but EMPTY, with numbered hints. An empty
// route never answers, so its page loads forever until you fill it in.
//
// Run:    npm install
//         DB_USER=student DB_PASS=student node app.js
// Stuck:  the filled-in version is labs/03-mysql-crud/app.js

// export DB_USER=student
// export DB_PASS=student

// mysql -u student -pstudent petsim

/* mysql -u student -pstudent -e "SELECT * FROM petsim.pets"          # database.table
   mysql -u student -pstudent petsim -e "SELECT * FROM pets"          # the database named after the login
   mysql -u student -pstudent -e "USE petsim; SELECT * FROM pets"     # USE first */
// =====================================================================
const { render } = require('ejs');
const express = require('express');
const mysql = require('mysql2/promise');
const path = require('path');

const app = express();

// CHANGE: your database. XAMPP's default is user 'root' with an empty password.
const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: 'petsim',
  decimalNumbers: true          // DECIMAL columns come back as numbers, not strings
});


// CHANGE: the choices for your <select> and your radio buttons
const SPECIES = ['Cat', 'Dog', 'Fox', 'Rabbit'];
const ACTIVITIES = ['Feed', 'Play', 'Reset'];

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));

// ---------- helpers ----------
function fmt(d) { return new Date(d).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; }
app.locals.fmt = fmt;

// CHANGE: one check per field (identical to 01)
function validate(b) {
  const errors = [];
  const name = (b.name || '').trim();
  const species = (b.species || '');

  if (name.length < 1 || name.length > 40) errors.push('Name must be 1 to 40 characters.');
  if(!SPECIES.includes(species)) errors.push("Choose a valid species.");

  return errors;
}

function clamp(v) {
  return Math.max(0, Math.min(100, v));
}

function current(pet) {
  const minutes = Math.floor((Date.now() - pet.updated_at) / 60000);
  return {
    hunger: clamp(pet.hunger + 2 * minutes),
    energy: clamp(pet.energy - minutes),
    happiness: clamp(pet.happiness - minutes)
  };
}

function mood(pet) {
  if(pet.hunger > 70) return "Hungry";
  if(pet.energy < 20) return "Exhausted";
  if(pet.happiness < 30) return "Sad";
  return "Happy";
}

// CHANGE: the values for INSERT and UPDATE, in the SAME order as the columns in the SQL
function values(b) {
  return [
    b.name.trim(),
    b.species
  ];
}

// the row of /items/:id, or null after sending the 404 page
async function findItem(req, res) {
  if (!/^\d+$/.test(req.params.id)) { res.status(404).render('404'); return null; }
  const [rows] = await db.query('SELECT * FROM items WHERE id = ?', [req.params.id]);
  if (rows.length === 0) { res.status(404).render('404'); return null; }
  const pet = rows[0];
  pet.updated_at = Number(pet.updated_at);
  return Object.assign(pet, current(pet));
}

function showForm(res, status, pet, errors) {
  res.status(status).render('form', {
    pet: pet,
    errors: errors,
    species: SPECIES
  });
}

// =====================================================================
// YOUR ROUTES. Fill them in from top to bottom, restarting after each one.
// Helpers you can call: validate(b), values(b), findItem(req, res),
// showForm(res, status, item, errors, editing)
// Every query: const [rows] = await db.query('... ? ...', [values])
// =====================================================================

// ---------- READ all: the WHERE clause is built piece by piece ----------
app.get('/', async function (req, res) {
  // 1. q and category exactly as in Mongo (category only if CATEGORIES includes it)
  // 2. where = [] and params = []
  // 3. when q isn't '':    where.push('title LIKE ?');   params.push('%' + q + '%')
  // 4. when a category:    where.push('category = ?');   params.push(category)
  // 5. sql = 'SELECT * FROM items', then + ' WHERE ' + where.join(' AND ') if where isn't empty,
  //    then + ' ORDER BY created_at DESC, id DESC'
  // 6. const [items] = await db.query(sql, params)
  // 7. render 'index' with items, q, category, categories: CATEGORIES
});

// ---------- CREATE (must stay ABOVE /items/:id) ----------
app.get('/pets/new', function (req, res) {
  // 1. showForm with status 200, item { available: true }, no errors, editing false
  showForm(res, 200, req.body, []);
});

app.post('/pets', async function (req, res) {
  // 1. errors = validate(req.body); if any: return showForm with 400, req.body, errors, false
  // 2. const [result] = await db.query(
  //      'INSERT INTO items (title, category, state, price, available, description) VALUES (?, ?, ?, ?, ?, ?)',
  //      values(req.body))
  // 3. redirect to '/items/' + result.insertId
  const errors = validate(req.body);
  if(errors.length > 0) return showForm(res, 400, req.body, errors);

  const now = new Date();
  const [result] = await db.query(
  'INSERT INTO pets (name, species, updated_at) VALUES (?, ?, ?)',
  values(req.body).concat([now]));

  await db.query(
    'INSERT INTO activities (pet_id, action, created_at) VALUES (?, ?, ?)', 
    [result.insertId, 'Adopted', now]);

  res.redirect('/pets/' + result.insertId);
});

// ---------- READ one ----------
app.get('/pets/:id', async function (req, res) {
  // 1. item = await findItem(req, res); if (!item) return;
  // 2. render 'show' with item
  const pet = await findItem(req, res);
  if(!pet) return;

  const [activities] = await db.query(
    'SELECT action, created_at FROM activities WHERE pet_id = ? ORDER BY created_at DESC, id DESC LIMIT 20',
    [pet.id]);

  res.render('show', {pet: pet, mood: mood(pet), activities: activities, species: SPECIES});
});

// ---------- UPDATE ----------
app.get('/pets/:id/edit', async function (req, res) {
  // 1. findItem
  // 2. showForm with 200, the item, no errors, editing true
  const pet = findItem(req, res);
  if(!pet) return;

  showForm(res, 200, pet, []);
});

app.post('/pets/:id/edit', async function (req, res) {
  // 1. findItem
  // 2. errors = validate(req.body); if any: return showForm with 400, Object.assign({ id: item.id }, req.body), errors, true
  // 3. await db.query('UPDATE items SET title = ?, category = ?, state = ?, price = ?, available = ?, description = ? WHERE id = ?',
  //                   values(req.body).concat([item.id]))          (the id is the LAST ?)
  // 4. redirect to '/items/' + item.id
  const pet = findItem(req, res);
  if(!pet) return;

  const errors = validate(req.body);
  if(errors.length > 0) return showForm(res, 400, pet, errors);
  const result = await db.query('UPDATE pet SET name = ?, species = ?, updated_at = ?, WHERE id = ?',
                     values(req.body).concat([pet.id]));

  const now = new Date();
  await db.query(
    'UPDATE activities pet_id = ? , action = ?, created_at = ?)', 
    [result.insertId, 'Adopted', now]);

  res.redirect('/pets' + pet.id);
});

// ---------- DELETE ----------
app.post('/items/:id/delete', async function (req, res) {
  // 1. findItem
  // 2. await db.query('DELETE FROM items WHERE id = ?', [item.id])
  // 3. redirect to '/'

  const pet = findItem(req, res);
  if(!pet) return;

  const result = db.query('DELETE FROM pets WHERE id = ?', [item.id]);
  db.query('DELETE FROM activities WHERE id = ?', [result.insertId]);
  
  res.redirect('/');
});

// =====================================================================
// Done for you below this line
// =====================================================================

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
