// Browser code (fetch). It logs in DevTools (F12), not in the terminal.
"use strict";

function $(id) { return document.getElementById(id); }

window.onload = function () {
  $("addForm").onsubmit = addTask;      // no () : the browser calls it on submit
  $("q").oninput = loadTasks;           // search while typing
  loadTasks();
};

// GET the list, then draw it
function loadTasks() {
  var q = $("q").value.trim();
  fetch("/api/tasks?q=" + encodeURIComponent(q))   // encode spaces, & and so on
    .then(function (response) {                     // 1st then: the envelope
      if (!response.ok) throw new Error("Error " + response.status);
      return response.json();                       // read the body as JSON
    })
    .then(render)                                   // 2nd then: the data
    .catch(function (err) { showError(err.message); });
}

// builds one <li> per task with createElement (never innerHTML with user text)
function render(tasks) {
  var list = $("tasks");
  list.innerHTML = "";                              // clear the old list
  for (var i = 0; i < tasks.length; i++) {
    var li = document.createElement("li");
    if (tasks[i].done) li.className = "done";

    var span = document.createElement("span");
    span.textContent = tasks[i].title;
    span.setAttribute("data-id", tasks[i].id);     // remember which task this is
    span.onclick = toggleTask;

    var del = document.createElement("button");
    del.textContent = "Delete";
    del.setAttribute("data-id", tasks[i].id);
    del.onclick = deleteTask;

    li.appendChild(span);
    li.appendChild(del);
    list.appendChild(li);
  }
  $("count").textContent = tasks.length + " task(s)";
  $("error").textContent = "";
}

// POST a JSON body. The server answers JSON: the new task, or { error }
function addTask(event) {
  event.preventDefault();                           // stop the page from reloading
  fetch("/api/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: $("title").value })
  })
    .then(function (response) { return response.json(); })
    .then(function (data) {
      if (data.error) return showError(data.error); // 400: show the server's message
      $("title").value = "";
      loadTasks();
    })
    .catch(function (err) { showError(err.message); });
}

function toggleTask() {
  var id = this.getAttribute("data-id");            // this = the clicked <span>
  fetch("/api/tasks/" + id + "/toggle", { method: "POST" })
    .then(function (response) { return response.json(); })
    .then(function (data) {
      if (data.error) return showError(data.error);
      loadTasks();
    })
    .catch(function (err) { showError(err.message); });
}

function deleteTask() {
  var id = this.getAttribute("data-id");
  fetch("/api/tasks/" + id, { method: "DELETE" })
    .then(function (response) { return response.json(); })
    .then(function (data) {
      if (data.error) return showError(data.error);
      loadTasks();
    })
    .catch(function (err) { showError(err.message); });
}

function showError(message) {
  $("error").textContent = message;
}
