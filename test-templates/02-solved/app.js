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
const fs = require('fs');
const mongoose = require('mongoose');
const path = require('path');

const app = express();
const MONGO_URL = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/skeleton';

// CHANGE: the choices for your <select> and your radio buttons
const CATEGORIES = ['Books', 'Electronics', 'Clothing', 'Keys & Cards' , 'Other'];
const TYPES = ['Lost', 'Found'];

// ---------- model: "Item" -> collection "items" ----------
// CHANGE: your fields, one per form input
const Report = mongoose.model('Item', new mongoose.Schema({
  title: String,                                 // <input type="text">                             // <select>
  type: String,
  category: String,                                 // radio buttons                                // <input type="number">
  location: String,  
  date: String,                         // checkbox
  description: String,
  email: String, 
  photo: String,
  claimed: { type: Boolean, default: false },                         // <textarea>
  createdAt: { type: Date, default: Date.now }   // filled in automatically
}));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));   // /style.css
app.use(express.urlencoded({ extended: true }));            // <form method="POST"> -> req.body

const multer = require('multer');
const UPLOADS = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS)) fs.mkdirSync(UPLOADS);
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOADS,
    filename: function (req, file, cb) { cb(null, Date.now() + '-' + file.originalname.replace(/[^\w.\-]/g, '_')); }
  })
});
app.use('/uploads', express.static(UPLOADS));     // so <img src="/uploads/..."> works

// ---------- helpers ----------
function today() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function isValidId(id) { return /^[0-9a-f]{24}$/i.test(id); }

// makes "c++" or "a.b" safe to use inside $regex
function escapeRegex(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

// Date -> "2026-12-08 14:30 UTC"
function fmt(d) { return new Date(d).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; }
app.locals.fmt = fmt;                             // every view can call fmt(...)

// CHANGE: one check per field. Returns a list of messages (empty = valid).
function validate(b, file, photoRequired) {
  const errors = [];
  const title = (b.title || '').trim();
  const location = (b.location || '').trim();

  if (title.length < 3 || title.length > 60) errors.push('Title must be 3 to 60 characters.');
  if (!CATEGORIES.includes(b.category)) errors.push('Choose a category.');
  if (!TYPES.includes(b.type)) errors.push('Choose Lost or Found.');
  if(location.length < 2 || location.length > 60) errors.push('Location should be between 2 to 60 characters.');
  if (!/^[a-zA-Z0-9._%+-]+@(mail\.aub\.edu|aub\.edu\.lb)$/.test(b.email || '')) {
    errors.push('You must use an AUB email.');
  }


  if(file){
    if(file.mimetype !== 'image/jpeg' && file.mimetype !== 'image/png') errors.push('The photo must be JPG or PNG image.');
    else if(file.size > 2 * 1024 * 1024) errors.push('The photo must be at most 2MB.');
  }else if (photoRequired) {
    errors.push('Choose a photo.');
  }

  if ((b.description || '').trim().length > 300) errors.push('The description can be at most 300 characters.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || '')) errors.push('Enter a valid date');
  else if (b.date > today()) errors.push('The date cannot be in future.');

  return errors;
}

// CHANGE: turns a VALID form into the object we save
function fields(b) {
  return {
    title: b.title.trim(),
    type: b.type,
    category: b.category,                      // req.body values are always strings
    location: b.location,   
    date: b.date,           // an unticked checkbox sends NOTHING
    description: (b.description || '').trim(),
    email: b.email
  };
}

// the item of /items/:id, or null after sending the 404 page
async function findItem(req, res) {
  if (!isValidId(req.params.id)) { res.status(404).render('404'); return null; }
  const report = await Report.findById(req.params.id);
  if (!report) { res.status(404).render('404'); return null; }
  return report;
}

// the ONE place that renders the form, so every render passes every variable
function showForm(res, status, report, errors, editing) {
  res.status(status).render('form', {
    report: report,
    errors: errors,
    editing: editing,
    action: editing ? '/items/' + report._id + '/edit' : '/report',
    types: TYPES,
    categories: CATEGORIES,
  });
}


function deleteFile(name){
    if(name) fs.unlink(path.join(UPLOADS, name), function() {});
}

// =====================================================================
// YOUR ROUTES. Fill them in from top to bottom, restarting after each one.
// Helpers you can call: validate(b), fields(b), findItem(req, res),
// showForm(res, status, item, errors, editing), escapeRegex(s)
// =====================================================================

// ---------- READ all: list, search, filter ----------
app.get('/', async function (req, res) {
  q = (req.query.q || '').trim();
  const category = CATEGORIES.includes(req.query.category) ? req.query.q : '';

  const filter = {};
  if (q !== '') filter.description = { $regex : escapeRegex(q), $options : 'i' }
  else if(category !== '') filter.category = category;

  const reports = await Report.find(filter).sort({createdAt : -1});
  const claimedCount = reports.filter(function(r) {return r.claimed; }).length;

  res.render('index', { reports: reports, q: q, category: category, categories: CATAGORIES, claimedCount: claimedCount });

});


app.get('/report', function (req, res){
    showForm(res, 200, {}, [], false);
});

app.post('/report', upload.single('photo') ,async function (req, res) {
  // 1. errors = validate(req.body)
  // 2. if there are errors: return showForm with 400, req.body, errors, false
  // 3. item = await Item.create(fields(req.body))
  // 4. redirect to '/items/' + item._id
  //-- Error checking on the server --//
  const errors = validate(req.body, req.file, true);
  if(errors.length > 0) {
    if(req.file) deleteFile(req.file.filename);
    return showForm(res, 400, req.body, errors, false);
  }
  //-- Adding the fields fromthe client side and the serverside --//
  const data = fields(req.body);
  data.photo = req.file.filename
  const report = await Report.create(data);
  res.redirect('/items/' + report._id);
});

// ---------- READ one ----------
app.get('/items/:id', async function (req, res) {
    const report = await findItem(req, res);
    res.render('show', {report: report});
});

// ---------- UPDATE ----------
app.get('/items/:id/edit', async function (req, res) {
  // 1. findItem as above
  // 2. showForm with 200, the item, no errors, editing true
  const report = await findItem(req, res);
  showForm(res, 200, report, [], true);
  
});

app.post('/items/:id/edit', upload.single('photo'), async function (req, res) {
  // 1. findItem
  // 2. errors = validate(req.body)
  // 3. if there are errors: return showForm with 400, Object.assign({ _id: item._id }, req.body), errors, true
  // 4. Object.assign(item, fields(req.body)), then await item.save()
  // 5. redirect to '/items/' + item._id
  const report = await findItem(req, res);
  const errors = validate(req.body, req.file, false);
  if(errors.length > 0) {

    if(req.file) deleteFile(req.file.filename);
    return showForm(res, 400, Object.assign({ _id: report._id, photo: report.photo }, req.body), errors, true);
  }

  Object.assign(report, fields(req.body));
  if(req.file){
    deleteFile(report.photo);
    report.photo = req.file.filename;
  }

  await report.save();
  res.redirect('/items/' + report._id);
});

app.post('/items/:id/claimed', async function(req, res){
    const report = await findItem(req, res);
    if(!report) return;
    report.claimed = !report.claimed;
    await report.save();

    res.redirect('items', report._id);
});

app.post('/items/:id/delete', async function(req, res){
    const report = await findItem(req, res);
    if(!report) return;

    await Report.findByIdAndDelete(report._id);
    deleteFile(report.photo);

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
//async function seedIfEmpty() {
//  if (await Item.countDocuments({}) > 0) return;
//  await Report.create({ title: 'Web Programming book', category: 'Books', state: 'Used', price: 25,
//                      available: true, description: 'Some notes in the margins.' });
//  await Report.create({ title: 'USB-C charger', category: 'Electronics', state: 'New', price: 15,
//                      available: false, description: '' });
//  console.log('Seeded 2 items');
//}

// ---------- connect, THEN listen ----------
mongoose.connect(MONGO_URL)
//  .then(seedIfEmpty)
  .then(function () {
    app.listen(3000, function () { console.log('http://localhost:3000'); });
  })
  .catch(function (err) { console.error('MongoDB connection failed:', err.message); });