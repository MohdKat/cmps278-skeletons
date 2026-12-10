// =====================================================================
// TEST TEMPLATE 01 - CRUD WITH MONGODB: the setup is done, the ROUTES are yours.
//
// Done for you: requires, the model, every helper, the 404 page, the seed
//               and the database connection.
// Each route below is declared but EMPTY, with numbered hints. An empty
// route never answers, so its page loads forever until you fill it in.
//
// Run:    npm install
//         MONGO_URL="your Atlas string" node app.js
// Stuck:  the filled-in version is labs/01-mongo-crud/app.js
// =====================================================================
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');

const app = express();
const MONGO_URL = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/skeleton';

// CHANGE: the choices for your <select> and your radio buttons
const CATEGORIES = ['Books', 'Electronics', 'Clothing', 'Other'];
const TYPES = ['Lost', 'Found'];

// ---------- model: "Item" -> collection "items" ----------
// CHANGE: your fields, one per form input
const Item = mongoose.model('Item', new mongoose.Schema({
  title: String, 
  type: String,                                // <input type="text">
  category: String,                              // <select>
  location: String,                                 // radio buttons
  date: String,  
  description: String,                               // <input type="number">
  claimed: { type: Boolean, default: false},                            // checkbox                           // <textarea>
  createdAt: { type: Date, default: Date.now }   // filled in automatically
}));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));   // /style.css
app.use(express.urlencoded({ extended: true }));            // <form method="POST"> -> req.body

// ---------- helpers ----------
function isValidId(id) { return /^[0-9a-f]{24}$/i.test(id); }

// makes "c++" or "a.b" safe to use inside $regex
function escapeRegex(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

// Date -> "2026-12-08 14:30 UTC"
function fmt(d) { return new Date(d).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; }
app.locals.fmt = fmt;                             // every view can call fmt(...)

// CHANGE: one check per field. Returns a list of messages (empty = valid).
function validate(b) {
  const errors = [];
  const title = (b.title || '').trim();
  const location = (b.location || '').trim();
  if (title.length < 3 || title.length > 60) errors.push('Title must be 3 to 60 characters.');
  if (location.length < 2 || location.length > 60) errors.push('The Location must be 3 to 60 characters.');
  if (!CATEGORIES.includes(b.category)) errors.push('Choose a category.');
  if (!TYPES.includes(b.type)) errors.push('Choose Lost or Found.');
  if (!/^[a-z]{2,3}\d{2,3}@(mail\.)?aub\.edu(\.lb)?$/.test(b.email || '')) errors.push('You must enter a valid AUB email address.');
  if ((b.description || '').trim().length > 300) errors.push('The description can be at most 300 characters.');

  return errors;
}

// CHANGE: turns a VALID form into the object we save
function fields(b) {
  return {
    title: b.title.trim(),
    category: b.category,
    location: b.location,
    type: b.type,
    email: b.email,                       // req.body values are always strings
    claimed: b.claimed, 
    date: (b.date || ''),             // an unticked checkbox sends NOTHING
    description: (b.description || '').trim()
  };
}

// the item of /items/:id, or null after sending the 404 page
async function findItem(req, res) {
  if (!isValidId(req.params.id)) { res.status(404).render('404'); return null; }
  const item = await Item.findById(req.params.id);
  if (!item) { res.status(404).render('404'); return null; }
  return item;
}

// the ONE place that renders the form, so every render passes every variable
function showForm(res, status, item, errors, editing) {
  res.status(status).render('form', {
    item: item,
    errors: errors,
    editing: editing,
    action: editing ? '/items/' + item._id + '/edit' : '/items',
    categories: CATEGORIES,
    types: TYPES
  });
}

// =====================================================================
// YOUR ROUTES. Fill them in from top to bottom, restarting after each one.
// Helpers you can call: validate(b), fields(b), findItem(req, res),
// showForm(res, status, item, errors, editing), escapeRegex(s)
// =====================================================================

// ---------- READ all: list, search, filter ----------
app.get('/', async function (req, res) {
  // 1. q = req.query.q, trimmed ('' if missing)
  // 2. category = req.query.category, but only if CATEGORIES includes it (else '')
  // 3. filter = {}; add title: { $regex: escapeRegex(q), $options: 'i' } when q isn't ''
  //                  add category when one was chosen
  // 4. items = await Item.find(filter).sort({ createdAt: -1 })
  // 5. render 'index' with items, q, category, categories: CATEGORIES

  q = (req.query.q || '').trim();
  const category = req.query.category;

  const filter = {};
  if(q !== '') filter.description = { $regex : escapeRegex(q), $options : 'i' };
  if(CATEGORIES.includes(category)) filter.category = category;

  const items = await Item.find(filter).sort({ createdAt : -1 });

  res.render('index', {q: q, category: category, categories: CATEGORIES});
});

// ---------- CREATE (must stay ABOVE /items/:id) ----------
app.get('/items/new', function (req, res) {
  // 1. showForm with status 200, item { available: true }, no errors, editing false
  showForm(res, 200, req.body, [], false);
});

app.post('/items', async function (req, res) {
  // 1. errors = validate(req.body)
  // 2. if there are errors: return showForm with 400, req.body, errors, false
  // 3. item = await Item.create(fields(req.body))
  // 4. redirect to '/items/' + item._id

  const errors = validate(req.body);
  if(errors.length > 0) return showForm(res, 400, req.body, errors, false);
  
  const item = await Item.create(fields(req.body));

  res.redirect('/items/' + item._id);
});

// ---------- READ one ----------
app.get('/items/:id', async function (req, res) {
  // 1. item = await findItem(req, res); if (!item) return;   (findItem already sent the 404)
  // 2. render 'show' with item

  const item = await findItem(req, res);
  if(!item) return;

  res.render('show', { item: item });
});

// ---------- UPDATE ----------
app.get('/items/:id/edit', async function (req, res) {
  // 1. findItem as above
  // 2. showForm with 200, the item, no errors, editing true
  const item = await findItem(req, res);
  if(!item) return;
  showForm(res, 200, item, [], true);
});

app.post('/items/:id/edit', async function (req, res) {
  // 1. findItem
  // 2. errors = validate(req.body)
  // 3. if there are errors: return showForm with 400, Object.assign({ _id: item._id }, req.body), errors, true
  // 4. Object.assign(item, fields(req.body)), then await item.save()
  // 5. redirect to '/items/' + item._id

  const item = await findItem(req, res);
  if(!item) return;
  const errors = validate(req.body);

  if(errors.length > 0) return showForm(res, 400, Object.assign({_id: item._id}, req.body) , errors, true);

  Object.assign(item, fields(req.body));

  await item.save();

  res.redirect('/items/' + item_id);
});

// ---------- DELETE ----------
app.post('/items/:id/delete', async function (req, res) {
  // 1. findItem
  // 2. await Item.findByIdAndDelete(item._id)
  // 3. redirect to '/'
  const item = await findItem(req, res);
  if(!item) return;
  await Item.findByIdAndDelete(item._id);

  res.redirect('/');

});

// =====================================================================
// Done for you below this line
// =====================================================================

// ---------- 404: after ALL routes ----------
app.use(function (req, res) {
  res.status(404).render('404');
});

// ---------- optional: example data when the collection is empty ----------
async function seedIfEmpty() {
  if (await Item.countDocuments({}) > 0) return;
  await Item.create({ title: 'Web Programming book', category: 'Books', state: 'Used', price: 25,
                      available: true, description: 'Some notes in the margins.' });
  await Item.create({ title: 'USB-C charger', category: 'Electronics', state: 'New', price: 15,
                      available: false, description: '' });
  console.log('Seeded 2 items');
}

// ---------- connect, THEN listen ----------
mongoose.connect(MONGO_URL)
  .then(seedIfEmpty)
  .then(function () {
    app.listen(3000, function () { console.log('http://localhost:3000'); });
  })
  .catch(function (err) { console.error('MongoDB connection failed:', err.message); });
