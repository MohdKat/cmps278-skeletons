// =====================================================================
// 02 - CRUD + ONE PHOTO PER ITEM (Express + EJS + Mongoose + multer)
// Same app as 01. Every line that is new for uploads is marked UPLOAD.
//
//   GET  /                    list   (+ ?q= search, ?category= filter)
//   GET  /items/new           empty form
//   POST /items               create (photo required) -> redirect to /items/:id
//   GET  /items/:id           details with the photo
//   GET  /items/:id/edit      filled form (photo optional: keep the old one)
//   POST /items/:id/edit      update (a new photo replaces the old FILE too)
//   POST /items/:id/delete    delete the item AND its file
//   anything else             404 page
//
// Run:    npm install
//         MONGO_URL="your Atlas string" node app.js
// Adapt:  search this file and views/ for CHANGE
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

// ---------- READ all ----------
app.get('/', async function (req, res) {
  const q = (req.query.q || '').trim();
  const category = CATEGORIES.includes(req.query.category) ? req.query.category : '';
  const filter = {};
  if (q !== '') filter.title = { $regex: escapeRegex(q), $options: 'i' };
  if (category !== '') filter.category = category;
  const items = await Item.find(filter).sort({ createdAt: -1 });
  res.render('index', { items: items, q: q, category: category, categories: CATEGORIES });
});

// ---------- CREATE ----------
app.get('/items/new', function (req, res) {
  showForm(res, 200, { available: true }, [], false);
});

// UPLOAD: upload.single('photo') runs first: it saves the file AND fills req.body
app.post('/items', upload.single('photo'), async function (req, res) {
  const errors = validate(req.body, req.file, true);
  if (errors.length > 0) {
    if (req.file) deleteFile(req.file.filename);   // UPLOAD: never keep a rejected file
    return showForm(res, 400, req.body, errors, false);
  }
  const data = fields(req.body);
  data.photo = req.file.filename;                  // UPLOAD
  const item = await Item.create(data);
  res.redirect('/items/' + item._id);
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

app.post('/items/:id/edit', upload.single('photo'), async function (req, res) {
  const item = await findItem(req, res);
  if (!item) { if (req.file) deleteFile(req.file.filename); return; }
  const errors = validate(req.body, req.file, false);             // UPLOAD: optional when editing
  if (errors.length > 0) {
    if (req.file) deleteFile(req.file.filename);
    const shown = Object.assign({ _id: item._id, photo: item.photo }, req.body);
    return showForm(res, 400, shown, errors, true);
  }
  Object.assign(item, fields(req.body));
  if (req.file) {                                  // UPLOAD: a new photo replaces the old FILE
    deleteFile(item.photo);
    item.photo = req.file.filename;
  }
  await item.save();
  res.redirect('/items/' + item._id);
});

// ---------- DELETE ----------
app.post('/items/:id/delete', async function (req, res) {
  const item = await findItem(req, res);
  if (!item) return;
  await Item.findByIdAndDelete(item._id);
  deleteFile(item.photo);                          // UPLOAD: the file goes too
  res.redirect('/');
});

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
