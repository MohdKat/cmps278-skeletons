// The same page as app.js, written with jQuery. Compare them line by line.

$(function () {                                     // = window.onload
  $("#addForm").on("submit", addTask);
  $("#q").on("input", loadTasks);
  loadTasks();
});

function loadTasks() {
  $.ajax({
    url: "/api/tasks",
    data: { q: $("#q").val().trim() },              // jQuery builds ?q=... and encodes it
    success: render,                                // the data arrives already parsed
    error: showError
  });
}

function render(tasks) {
  var list = $("#tasks").empty();                   // clear the old list
  tasks.forEach(function (t) {
    var li = $("<li>").toggleClass("done", t.done);
    $("<span>", { text: t.title }).attr("data-id", t.id).on("click", toggleTask).appendTo(li);
    $("<button>", { text: "Delete" }).attr("data-id", t.id).on("click", deleteTask).appendTo(li);
    list.append(li);
  });
  $("#count").text(tasks.length + " task(s)");
  $("#error").hide();
}

function addTask(event) {
  event.preventDefault();
  $.ajax({
    url: "/api/tasks",
    method: "POST",
    contentType: "application/json",                // tell the server the body is JSON
    data: JSON.stringify({ title: $("#title").val() }),
    success: function () {
      $("#title").val("");
      loadTasks();
    },
    error: showError
  });
}

function toggleTask() {
  $.ajax({ url: "/api/tasks/" + $(this).attr("data-id") + "/toggle", method: "POST",
           success: loadTasks, error: showError });
}

function deleteTask() {
  $.ajax({ url: "/api/tasks/" + $(this).attr("data-id"), method: "DELETE",
           success: loadTasks, error: showError });
}

// xhr.responseJSON holds the server's { error } when it sent one
function showError(xhr) {
  var message = (xhr.responseJSON && xhr.responseJSON.error) || ("Error " + xhr.status + ": " + xhr.statusText);
  $("#error").text(message).slideDown();
}
