// =====================================================================
// TEST TEMPLATE 02 - CRUD + PHOTO: the setup is done, the ROUTES are yours.
//
// Done for you: requires, paths, multer, the model, every helper, the 404 page
// and the database connection. Each route below is declared but EMPTY, with
// numbered hints. An empty route never answers, so its page loads forever
// until you fill it in (the "answer once" rule).
//
// Run:    npm install
//         MONGO_URL="your Atlas string" node app.js
// Stuck:  the filled-in version is labs/02-mongo-crud-upload/app.js
// =====================================================================
const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');                  // UPLOAD
const fs = require('fs');                          // UPLOAD: to delete files
const path = require('path');

const app = express();
const MONGO_URL = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/skeleton';

// UPLOAD: the folder for the photos (created if missing)
const UPLOADS = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS)) fs.mkdirSync(UPLOADS);

// CHANGE: the choices for your <select> and your radio buttons
const CATEGORIES = ['Books', 'Electronics', 'Clothing', 'Other'];
const STATES = ['New', 'Used'];

// ---------- model: "Item" -> collection "items" ----------
// CHANGE: your fields, one per form input
const Item = mongoose.model('Item', new mongoose.Schema({
  title: String,
  category: String,
  state: String,
  price: Number,
  available: Boolean,
  description: String,
  photo: String,                                   // UPLOAD: only the FILE NAME, never the file
  createdAt: { type: Date, default: Date.now }
}));

// UPLOAD: multer saves the file to uploads/ with a unique name
const storage = multer.diskStorage({
  destination: UPLOADS,
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname.replace(/[^\w.\-]/g, '_'));
  }
});
const upload = multer({ storage: storage });

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));   // /style.css
app.use('/uploads', express.static(UPLOADS));               // UPLOAD: /uploads/<file name>
app.use(express.urlencoded({ extended: true }));            // the delete form (no file)

// ---------- helpers ----------
function isValidId(id) { return /^[0-9a-f]{24}$/i.test(id); }

function escapeRegex(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function fmt(d) { return new Date(d).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; }
app.locals.fmt = fmt;

// UPLOAD: deletes a file from uploads/ (no error if it is already gone)
function deleteFile(name) {
  if (name) fs.unlink(path.join(UPLOADS, name), function () {});
}

// CHANGE: one check per field. UPLOAD: file = req.file (undefined if none was chosen)
function validate(b, file, photoRequired) {
  const errors = [];
  const title = (b.title || '').trim();
  if (title.length < 3 || title.length > 60) errors.push('Title must be 3 to 60 characters.');
  if (!CATEGORIES.includes(b.category)) errors.push('Choose a category.');
  if (!STATES.includes(b.state)) errors.push('Choose New or Used.');
  if (!/^\d+(\.\d{1,2})?$/.test(b.price || '') || Number(b.price) > 10000) {
    errors.push('Price must be a number from 0 to 10000.');
  }
  if ((b.description || '').trim().length > 300) errors.push('The description can be at most 300 characters.');
  if (file) {                                                          // UPLOAD
    if (file.mimetype !== 'image/jpeg' && file.mimetype !== 'image/png') {
      errors.push('The photo must be a JPG or PNG image.');
    } else if (file.size > 2 * 1024 * 1024) {
      errors.push('The photo must be at most 2 MB.');
    }
  } else if (photoRequired) {
    errors.push('Choose a photo.');
  }
  return errors;
}

// CHANGE: turns a VALID form into the object we save (the photo is handled apart)
function fields(b) {
  return {
    title: b.title.trim(),
    category: b.category,
    state: b.state,
    price: Number(b.price),
    available: b.available === 'on',
    description: (b.description || '').trim()
  };
}

async function findItem(req, res) {
  if (!isValidId(req.params.id)) { res.status(404).render('404'); return null; }
  const item = await Item.findById(req.params.id);
  if (!item) { res.status(404).render('404'); return null; }
  return item;
}

function showForm(res, status, item, errors, editing) {
  res.status(status).render('form', {
    item: item,
    errors: errors,
    editing: editing,
    action: editing ? '/items/' + item._id + '/edit' : '/items',
    categories: CATEGORIES,
    states: STATES
  });
}

// =====================================================================
// YOUR ROUTES. Fill them in from top to bottom, restarting after each one.
// Helpers you can call: validate(b, file, photoRequired), fields(b),
// findItem(req, res), showForm(res, status, item, errors, editing),
// deleteFile(name), escapeRegex(s)
// =====================================================================

// ---------- READ all: list, search, filter ----------
app.get('/', async function (req, res) {
  // 1. q = req.query.q, trimmed ('' if missing)
  // 2. category = req.query.category, but only if CATEGORIES includes it (else '')
  // 3. filter = {}; add title: { $regex: escapeRegex(q), $options: 'i' } when q isn't ''
  //                  add category when one was chosen
  // 4. items = await Item.find(filter).sort({ createdAt: -1 })
  // 5. render 'index' with items, q, category, categories: CATEGORIES
});

// ---------- CREATE (must stay ABOVE /items/:id) ----------
app.get('/items/new', function (req, res) {
  // 1. showForm with status 200, item { available: true }, no errors, editing false
});

app.post('/items', upload.single('photo'), async function (req, res) {
  // 1. errors = validate(req.body, req.file, true)        (a photo is required)
  // 2. if there are errors: delete the uploaded file (if any), then
  //    return showForm with 400, req.body, errors, false
  // 3. data = fields(req.body); data.photo = req.file.filename
  // 4. item = await Item.create(data)
  // 5. redirect to '/items/' + item._id
});

// ---------- READ one ----------
app.get('/items/:id', async function (req, res) {
  // 1. item = await findItem(req, res); if (!item) return;   (findItem already sent the 404)
  // 2. render 'show' with item
});

// ---------- UPDATE ----------
app.get('/items/:id/edit', async function (req, res) {
  // 1. findItem as above
  // 2. showForm with 200, the item, no errors, editing true
});

app.post('/items/:id/edit', upload.single('photo'), async function (req, res) {
  // 1. findItem. If it's missing, delete the uploaded file (if any) and return
  // 2. errors = validate(req.body, req.file, false)       (the photo is optional here)
  // 3. if there are errors: delete the uploaded file, then
  //    return showForm with 400, Object.assign({ _id: item._id, photo: item.photo }, req.body), errors, true
  // 4. Object.assign(item, fields(req.body))
  // 5. if a new photo came: deleteFile(item.photo), then item.photo = req.file.filename
  // 6. await item.save(), then redirect to the item
});

// ---------- DELETE ----------
app.post('/items/:id/delete', async function (req, res) {
  // 1. findItem
  // 2. await Item.findByIdAndDelete(item._id)
  // 3. deleteFile(item.photo)
  // 4. redirect to '/'
});

// =====================================================================
// Done for you below this line
// =====================================================================

// ---------- 404: after ALL routes ----------
app.use(function (req, res) {
  res.status(404).render('404');
});

// ---------- connect, THEN listen ----------
mongoose.connect(MONGO_URL)
  .then(function () {
    app.listen(3000, function () { console.log('http://localhost:3000'); });
  })
  .catch(function (err) { console.error('MongoDB connection failed:', err.message); });
