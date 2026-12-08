// TEST TEMPLATE 05 - browser side, fetch version. It logs in DevTools (F12), not in the terminal.
// Done for you: the $ helper, the wiring in window.onload, showError.
// Yours: the five functions below. Stuck? labs/05-json-api-ajax/public/app.js
"use strict";

function $(id) { return document.getElementById(id); }

window.onload = function () {
  $("addForm").onsubmit = addTask;      // no () : the browser calls it on submit
  $("q").oninput = loadTasks;           // search while typing
  loadTasks();
};

// GET the list, then draw it
function loadTasks() {
  // 1. q = the value of #q, trimmed
  // 2. fetch("/api/tasks?q=" + encodeURIComponent(q))
  // 3. 1st .then(function (response) {...}): if !response.ok, throw new Error("Error " + response.status);
  //    otherwise return response.json()
  // 4. 2nd .then(render)
  // 5. .catch(function (err) { showError(err.message); })
}

// one <li> per task: a <span> with the title and a Delete <button>
function render(tasks) {
  // 1. empty #tasks (innerHTML = "")
  // 2. loop over tasks. For each one:
  //      li = createElement("li"), with className "done" if the task is done
  //      span = createElement("span"): textContent = title, setAttribute("data-id", id), onclick = toggleTask
  //      del = createElement("button"): textContent "Delete", the same data-id, onclick = deleteTask
  //      append span and del to li, then li to #tasks
  // 3. #count gets tasks.length + " task(s)"; #error gets ""
}

// POST a JSON body
function addTask(event) {
  // 1. event.preventDefault()                       (or the page reloads)
  // 2. fetch("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" },
  //                          body: JSON.stringify({ title: <the value of #title> }) })
  // 3. .then(function (response) { return response.json(); })
  // 4. .then(function (data) {...}): if data.error, return showError(data.error);
  //    otherwise empty #title and call loadTasks()
  // 5. .catch as in loadTasks
}

function toggleTask() {
  // 1. id = this.getAttribute("data-id")            (this = the clicked <span>)
  // 2. fetch("/api/tasks/" + id + "/toggle", { method: "POST" }), then .json(), then the same
  //    data.error check, then loadTasks()
}

function deleteTask() {
  // 1. the same as toggleTask, with fetch("/api/tasks/" + id, { method: "DELETE" })
}

function showError(message) {
  $("error").textContent = message;
}
