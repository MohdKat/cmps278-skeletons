// The booking page: the map, the AJAX call for the slots, and the live total.
"use strict";

function $(id) { return document.getElementById(id); }

var currentArea = null;      // the play area whose slots are shown

window.onload = function () {
  $("date").onchange = function () { if (currentArea) loadArea(currentArea); };
  $("persons").oninput = updateTotal;
  loadAreas();
};

// AJAX 1: every play area -> a marker on the map + a button
function loadAreas() {
  fetch("/api/areas")
    .then(function (response) { return response.json(); })
    .then(function (areas) {
      showMap(areas);
      areas.forEach(function (a) {
        var b = document.createElement("button");
        b.type = "button";                                  // not a submit button
        b.textContent = a.location;
        b.className = "area-btn";
        b.setAttribute("data-id", a.id);
        b.onclick = function () { loadArea(a.id); };
        $("areas").appendChild(b);
      });
    });
}

function showMap(areas) {
  if (typeof L === "undefined") { $("map").style.display = "none"; return; }   // no map: the buttons still work
  var map = L.map("map").setView([34.1, 35.7], 9);                            // Lebanon
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);
  areas.forEach(function (a) {
    L.marker([a.lat, a.lng]).addTo(map).bindTooltip(a.location).on("click", function () { loadArea(a.id); });
  });
}

// AJAX 2: the courts and slots of one area on the chosen date
function loadArea(id) {
  currentArea = id;
  var buttons = document.querySelectorAll(".area-btn");
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].classList.toggle("active", buttons[i].getAttribute("data-id") === String(id));
  }
  fetch("/api/areas/" + id + "/slots?date=" + encodeURIComponent($("date").value))
    .then(function (response) { return response.json(); })
    .then(function (data) {
      if (data.error) { $("area-info").textContent = data.error; $("courts").innerHTML = ""; updateTotal(); return; }
      $("area-info").textContent = data.area.location + " · " + data.courts.length + " court(s) · " +
        (data.weekend ? "weekend prices" : "weekday prices");
      renderCourts(data.courts);
    })
    .catch(function () { $("area-info").textContent = "Could not load the slots."; });
}

// one block per court; one checkbox per slot; a taken slot is shown but disabled
function renderCourts(courts) {
  var box = $("courts");
  box.innerHTML = "";
  courts.forEach(function (court) {
    var block = document.createElement("div");
    block.className = "court";
    var h = document.createElement("h3");
    h.textContent = "Court " + court.courtId;
    block.appendChild(h);

    var grid = document.createElement("div");
    grid.className = "slots";
    court.slots.forEach(function (s) {
      var label = document.createElement("label");
      label.className = "slot" + (s.available ? "" : " taken");
      var input = document.createElement("input");
      input.type = "checkbox";
      input.name = "slots";                                 // the server receives every ticked value
      input.value = court.courtId + "|" + s.time;          // "1|16:30"
      input.disabled = !s.available;                        // shown, but cannot be chosen
      input.setAttribute("data-price", s.price);
      input.onchange = updateTotal;
      label.appendChild(input);
      label.appendChild(document.createTextNode(" " + s.time + (s.available ? " · $" + s.price : " · taken")));
      grid.appendChild(label);
    });
    block.appendChild(grid);
    box.appendChild(block);
  });
  updateTotal();
}

// total = sum of the ticked slots' prices × persons (the server computes it again)
function updateTotal() {
  var ticked = document.querySelectorAll('#courts input[name="slots"]:checked');
  var perPerson = 0;
  for (var i = 0; i < ticked.length; i++) perPerson += parseFloat(ticked[i].getAttribute("data-price"));
  var persons = parseInt($("persons").value, 10) || 0;
  $("total").textContent = "$" + (perPerson * persons).toFixed(2);
  $("confirm").disabled = ticked.length === 0 || persons < 1;
}
