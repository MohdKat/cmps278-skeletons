// =====================================================================
// 05 - A JSON API on a file (Express + fs), called from the browser
//
//   GET    /api/tasks?q=...         -> [ {id, title, done}, ... ]   (q filters titles)
//   POST   /api/tasks  {title}      -> 201 + the new task           (400 + {error} if invalid)
//   POST   /api/tasks/:id/toggle    -> the task with done flipped   (404 + {error} if unknown)
//   DELETE /api/tasks/:id           -> {ok: true}                   (404 + {error} if unknown)
//   public/index.html               the page, using fetch       (public/app.js)
//   public/jquery.html              the same page, using jQuery (public/app-jquery.js)
//
// The server ONLY sends JSON. The browser builds the HTML (no EJS here).
// Every answer is JSON, and errors are { error: "message" } with a 4xx status.
//
// Run:    npm install
//         node app.js        then open http://localhost:3000
// =====================================================================
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const DATA = path.join(__dirname, 'data.json');          // CHANGE: your data file

app.use(express.static(path.join(__dirname, 'public')));  // index.html, app.js, style.css
app.use(express.json());                                  // a JSON body (fetch / $.ajax) -> req.body

// ---------- the file, read and written with callbacks (as in Lab 7) ----------
function readTasks(callback) {
  fs.readFile(DATA, 'utf8', function (err, text) {
    if (err) return callback([]);                         // no file yet = an empty list
    try { callback(JSON.parse(text)); }                   // text -> array of objects
    catch (e) { callback([]); }                           // a broken file = an empty list
  });
}

function writeTasks(tasks, callback) {
  fs.writeFile(DATA, JSON.stringify(tasks, null, 2), callback);   // array -> text
}

// the position of task :id in the array, or -1
function indexOfId(tasks, idText) {
  for (let i = 0; i < tasks.length; i++) {
    if (String(tasks[i].id) === idText) return i;
  }
  return -1;
}

// ---------- READ (with a search) ----------
app.get('/api/tasks', function (req, res) {
  const q = (req.query.q || '').trim().toLowerCase();
  readTasks(function (tasks) {
    const shown = tasks.filter(function (t) { return t.title.toLowerCase().indexOf(q) !== -1; });
    res.json(shown);                                      // = Content-Type JSON + JSON.stringify
  });
});

// ---------- CREATE ----------
app.post('/api/tasks', function (req, res) {
  const title = ((req.body && req.body.title) || '').trim();   // req.body is undefined if no JSON was sent
  if (title.length < 1 || title.length > 80) {                 // CHANGE: your rules
    return res.status(400).json({ error: 'A task must be 1 to 80 characters.' });
  }
  readTasks(function (tasks) {
    let max = 0;
    tasks.forEach(function (t) { if (t.id > max) max = t.id; });
    const task = { id: max + 1, title: title, done: false };
    tasks.push(task);
    writeTasks(tasks, function (err) {
      if (err) return res.status(500).json({ error: 'Could not save.' });
      res.status(201).json(task);                         // answer INSIDE the callback
    });
  });
});

// ---------- UPDATE ----------
app.post('/api/tasks/:id/toggle', function (req, res) {
  readTasks(function (tasks) {
    const i = indexOfId(tasks, req.params.id);
    if (i === -1) return res.status(404).json({ error: 'No task ' + req.params.id });
    tasks[i].done = !tasks[i].done;
    writeTasks(tasks, function (err) {
      if (err) return res.status(500).json({ error: 'Could not save.' });
      res.json(tasks[i]);
    });
  });
});

// ---------- DELETE ----------
app.delete('/api/tasks/:id', function (req, res) {
  readTasks(function (tasks) {
    const i = indexOfId(tasks, req.params.id);
    if (i === -1) return res.status(404).json({ error: 'No task ' + req.params.id });
    tasks.splice(i, 1);                                   // remove 1 element at position i
    writeTasks(tasks, function (err) {
      if (err) return res.status(500).json({ error: 'Could not save.' });
      res.json({ ok: true });
    });
  });
});

// ---------- unknown API URLs answer JSON too ----------
app.use('/api', function (req, res) {
  res.status(404).json({ error: 'Not found' });
});

app.listen(3000, function () { console.log('http://localhost:3000'); });
