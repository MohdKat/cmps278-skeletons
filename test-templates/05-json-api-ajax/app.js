// =====================================================================
// TEST TEMPLATE 05 - JSON API + FETCH/JQUERY: the setup is done, the ROUTES are yours.
//
// Done for you: requires, express.json(), readTasks/writeTasks/indexOfId, the
//               JSON 404, the pages. Fill in the API here, then public/app.js
//               (fetch) and public/app-jquery.js (jQuery).
// Each route below is declared but EMPTY, with numbered hints. An empty
// route never answers, so its page loads forever until you fill it in.
//
// Run:    npm install
//         node app.js
// Stuck:  the filled-in version is labs/05-json-api-ajax/app.js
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

// =====================================================================
// YOUR ROUTES. Fill them in from top to bottom, restarting after each one.
// Helpers you can call: readTasks(callback), writeTasks(tasks, callback), indexOfId(tasks, idText)
// Every answer is JSON: res.json(x), errors as res.status(4xx).json({ error: '...' })
// Answer INSIDE the callbacks, never after them.
// =====================================================================

// ---------- READ (with a search) ----------
app.get('/api/tasks', function (req, res) {
  // 1. q = req.query.q, trimmed and lowercased ('' if missing)
  // 2. readTasks(function (tasks) { ... }). Inside:
  //      keep the tasks whose title (lowercased) contains q (indexOf(q) !== -1), then res.json them
});

// ---------- CREATE ----------
app.post('/api/tasks', function (req, res) {
  // 1. title = ((req.body && req.body.title) || '').trim()     (req.body is undefined if no JSON came)
  // 2. if it's not 1 to 80 characters: return res.status(400).json({ error: ... })
  // 3. readTasks: find the largest id (max), build { id: max + 1, title: title, done: false }, push it
  // 4. writeTasks(tasks, function (err) { ... }). Inside: 500 json if err, else res.status(201).json(task)
});

// ---------- UPDATE ----------
app.post('/api/tasks/:id/toggle', function (req, res) {
  // 1. readTasks; i = indexOfId(tasks, req.params.id)
  // 2. if i is -1: return res.status(404).json({ error: 'No task ' + req.params.id })
  // 3. tasks[i].done = !tasks[i].done
  // 4. writeTasks, then res.json(tasks[i]) inside its callback
});

// ---------- DELETE ----------
app.delete('/api/tasks/:id', function (req, res) {
  // 1. readTasks; i = indexOfId(...); 404 json if -1
  // 2. tasks.splice(i, 1)
  // 3. writeTasks, then res.json({ ok: true }) inside its callback
});

// =====================================================================
// Done for you below this line
// =====================================================================

// ---------- unknown API URLs answer JSON too ----------
app.use('/api', function (req, res) {
  res.status(404).json({ error: 'Not found' });
});

app.listen(3000, function () { console.log('http://localhost:3000'); });
