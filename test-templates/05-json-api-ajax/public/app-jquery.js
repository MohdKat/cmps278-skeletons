// TEST TEMPLATE 05 - browser side, jQuery version (open /jquery.html).
// Done for you: the wiring in $(function ...) and showError.
// Yours: the five functions below. Stuck? labs/05-json-api-ajax/public/app-jquery.js

$(function () {                                     // = window.onload
  $("#addForm").on("submit", addTask);
  $("#q").on("input", loadTasks);
  loadTasks();
});

function loadTasks() {
  // $.ajax({ url: "/api/tasks", data: { q: <#q's value, trimmed> }, success: render, error: showError })
}

function render(tasks) {
  // 1. list = $("#tasks").empty()
  // 2. tasks.forEach(function (t) {...}). For each:
  //      li = $("<li>").toggleClass("done", t.done)
  //      $("<span>", { text: t.title }).attr("data-id", t.id).on("click", toggleTask).appendTo(li)
  //      the same for a $("<button>", { text: "Delete" }) with deleteTask
  //      list.append(li)
  // 3. $("#count").text(...); $("#error").hide()
}

function addTask(event) {
  // 1. event.preventDefault()
  // 2. $.ajax({ url: "/api/tasks", method: "POST", contentType: "application/json",
  //             data: JSON.stringify({ title: $("#title").val() }),
  //             success: function () { empty #title, then loadTasks() },
  //             error: showError })
}

function toggleTask() {
  // $.ajax({ url: "/api/tasks/" + $(this).attr("data-id") + "/toggle", method: "POST",
  //          success: loadTasks, error: showError })
}

function deleteTask() {
  // the same, with url "/api/tasks/" + the id, and method "DELETE"
}

// xhr.responseJSON holds the server's { error } when it sent one
function showError(xhr) {
  var message = (xhr.responseJSON && xhr.responseJSON.error) || ("Error " + xhr.status + ": " + xhr.statusText);
  $("#error").text(message).slideDown();
}
