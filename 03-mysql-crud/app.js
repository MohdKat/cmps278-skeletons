// =====================================================================
// 03 - CRUD with Express + EJS + MySQL (mysql2)
// The same app as 01, on a table instead of a collection.
//
//   GET  /                    list   (+ ?q= search, ?category= filter)
//   GET  /items/new           empty form
//   POST /items               INSERT -> redirect to /items/:id
//   GET  /items/:id           details
//   GET  /items/:id/edit      filled form
//   POST /items/:id/edit      UPDATE -> redirect to /items/:id
//   POST /items/:id/delete    DELETE -> redirect to /
//   anything else             404 page
//
// Run:    mysql -u student -p < schema.sql   (once)
//         npm install
//         DB_USER=student DB_PASS=student node app.js
// Adapt:  search this file, schema.sql and views/ for CHANGE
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

// ---------- READ all: the WHERE clause is built piece by piece ----------
app.get('/', async function (req, res) {
  const q = (req.query.q || '').trim();
  const category = CATEGORIES.includes(req.query.category) ? req.query.category : '';
  const where = [];
  const params = [];
  if (q !== '') { where.push('title LIKE ?'); params.push('%' + q + '%'); }   // CHANGE: column to search
  if (category !== '') { where.push('category = ?'); params.push(category); }
  let sql = 'SELECT * FROM items';
  if (where.length > 0) sql += ' WHERE ' + where.join(' AND ');
  sql += ' ORDER BY created_at DESC, id DESC';
  const [items] = await db.query(sql, params);    // ALWAYS ? placeholders, never + req.query...
  res.render('index', { items: items, q: q, category: category, categories: CATEGORIES });
});

// ---------- CREATE ----------
app.get('/items/new', function (req, res) {
  showForm(res, 200, { available: true }, [], false);
});

app.post('/items', async function (req, res) {
  const errors = validate(req.body);
  if (errors.length > 0) return showForm(res, 400, req.body, errors, false);
  const [result] = await db.query(
    'INSERT INTO items (title, category, state, price, available, description) VALUES (?, ?, ?, ?, ?, ?)',
    values(req.body));
  res.redirect('/items/' + result.insertId);      // the id MySQL just gave the new row
});

// ---------- READ one ----------
app.get('/items/:id', async function (req, res) {
  const item = await findItem(req, res);
  if (!item) return;
  res.render('show', { item: item });
});

// ---------- UPDATE ----------
app.get('/items/:id/edit', async function (req, res) {
  const item = await findItem(req, res);
  if (!item) return;
  showForm(res, 200, item, [], true);
});

app.post('/items/:id/edit', async function (req, res) {
  const item = await findItem(req, res);
  if (!item) return;
  const errors = validate(req.body);
  if (errors.length > 0) {
    return showForm(res, 400, Object.assign({ id: item.id }, req.body), errors, true);
  }
  await db.query(
    'UPDATE items SET title = ?, category = ?, state = ?, price = ?, available = ?, description = ? WHERE id = ?',
    values(req.body).concat([item.id]));          // the id is the LAST ?
  res.redirect('/items/' + item.id);
});

// ---------- DELETE ----------
app.post('/items/:id/delete', async function (req, res) {
  const item = await findItem(req, res);
  if (!item) return;
  await db.query('DELETE FROM items WHERE id = ?', [item.id]);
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
