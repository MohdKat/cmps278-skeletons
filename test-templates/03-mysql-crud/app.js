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
// =====================================================================
const express = require('express');
const mysql = require('mysql2/promise');
const path = require('path');

const app = express();

// CHANGE: your database. XAMPP's default is user 'root' with an empty password.
const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: 'skeleton',
  decimalNumbers: true          // DECIMAL columns come back as numbers, not strings
});

// CHANGE: the choices for your <select> and your radio buttons
const CATEGORIES = ['Books', 'Electronics', 'Clothing', 'Other'];
const STATES = ['New', 'Used'];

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
  const title = (b.title || '').trim();
  if (title.length < 3 || title.length > 60) errors.push('Title must be 3 to 60 characters.');
  if (!CATEGORIES.includes(b.category)) errors.push('Choose a category.');
  if (!STATES.includes(b.state)) errors.push('Choose New or Used.');
  if (!/^\d+(\.\d{1,2})?$/.test(b.price || '') || Number(b.price) > 10000) {
    errors.push('Price must be a number from 0 to 10000.');
  }
  if ((b.description || '').trim().length > 300) errors.push('The description can be at most 300 characters.');
  return errors;
}

// CHANGE: the values for INSERT and UPDATE, in the SAME order as the columns in the SQL
function values(b) {
  return [
    b.title.trim(),
    b.category,
    b.state,
    Number(b.price),
    b.available === 'on',                         // an unticked checkbox sends NOTHING
    (b.description || '').trim()
  ];
}

// the row of /items/:id, or null after sending the 404 page
async function findItem(req, res) {
  if (!/^\d+$/.test(req.params.id)) { res.status(404).render('404'); return null; }
  const [rows] = await db.query('SELECT * FROM items WHERE id = ?', [req.params.id]);
  if (rows.length === 0) { res.status(404).render('404'); return null; }
  return rows[0];
}

function showForm(res, status, item, errors, editing) {
  res.status(status).render('form', {
    item: item,
    errors: errors,
    editing: editing,
    action: editing ? '/items/' + item.id + '/edit' : '/items',
    categories: CATEGORIES,
    states: STATES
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
app.get('/items/new', function (req, res) {
  // 1. showForm with status 200, item { available: true }, no errors, editing false
});

app.post('/items', async function (req, res) {
  // 1. errors = validate(req.body); if any: return showForm with 400, req.body, errors, false
  // 2. const [result] = await db.query(
  //      'INSERT INTO items (title, category, state, price, available, description) VALUES (?, ?, ?, ?, ?, ?)',
  //      values(req.body))
  // 3. redirect to '/items/' + result.insertId
});

// ---------- READ one ----------
app.get('/items/:id', async function (req, res) {
  // 1. item = await findItem(req, res); if (!item) return;
  // 2. render 'show' with item
});

// ---------- UPDATE ----------
app.get('/items/:id/edit', async function (req, res) {
  // 1. findItem
  // 2. showForm with 200, the item, no errors, editing true
});

app.post('/items/:id/edit', async function (req, res) {
  // 1. findItem
  // 2. errors = validate(req.body); if any: return showForm with 400, Object.assign({ id: item.id }, req.body), errors, true
  // 3. await db.query('UPDATE items SET title = ?, category = ?, state = ?, price = ?, available = ?, description = ? WHERE id = ?',
  //                   values(req.body).concat([item.id]))          (the id is the LAST ?)
  // 4. redirect to '/items/' + item.id
});

// ---------- DELETE ----------
app.post('/items/:id/delete', async function (req, res) {
  // 1. findItem
  // 2. await db.query('DELETE FROM items WHERE id = ?', [item.id])
  // 3. redirect to '/'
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
