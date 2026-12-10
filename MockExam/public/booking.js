// =====================================================================
// STEP 6 - THE BROWSER SIDE of the booking page (runs in the browser: logs go to DevTools)
//   6a  load the places            -> fetch('/api/areas')                    -> markers + buttons
//   6b  the map                    -> Leaflet (no API key); Google Maps version at the bottom
//   6c  load what can be booked    -> fetch('/api/areas/:id/slots?date=')    -> checkboxes
//   6d  the live total             -> sum of the ticked prices x persons
// VARIABLE: the ids of views/index.ejs (#date, #persons, #map, #areas, #courts, #total, #confirm)
//           and the field names of the JSON (STEP 5 in app.js)
// =====================================================================
"use strict";

function $(id) { return document.getElementById(id); }

var currentArea = null;      // the place whose options are shown

window.onload = function () {
  $("date").onchange = function () { if (currentArea) loadArea(currentArea); };   // a new date -> reload
  $("persons").oninput = updateTotal;
  loadAreas();
};

// ---------- STEP 6a: every place -> a marker on the map + a button ----------
function loadAreas() {
  fetch("/api/areas")
    .then(function (response) { return response.json(); })
    .then(function (areas) {
      showMap(areas);
      areas.forEach(function (a) {
        var b = document.createElement("button");
        b.type = "button";                                  // NOT a submit button (it sits inside the form)
        b.textContent = a.location;
        b.className = "area-btn";
        b.setAttribute("data-id", a.id);
        b.onclick = function () { loadArea(a.id); };
        $("areas").appendChild(b);
      });
    });
}

// ---------- STEP 6b: the map (Leaflet + OpenStreetMap: no key needed) ----------
// VARIABLE: the centre and zoom of setView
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

// ---------- STEP 6c: what can be booked at one place on the chosen date ----------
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

// one block per unit; one checkbox per option; a taken option is SHOWN but disabled
// VARIABLE: the labels; keep name="slots" and value="unitId|option" (STEP 7 reads them)
function renderCourts(courts) {
  var container = $("courts");
  container.innerHTML = "";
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
    container.appendChild(block);
  });
  updateTotal();
}

// ---------- STEP 6d: total = sum of the ticked prices x persons (the server computes it again) ----------
function updateTotal() {
  var ticked = document.querySelectorAll('#courts input[name="slots"]:checked');
  var perPerson = 0;
  for (var i = 0; i < ticked.length; i++) perPerson += parseFloat(ticked[i].getAttribute("data-price"));
  var persons = parseInt($("persons").value, 10) || 0;
  $("total").textContent = "$" + (perPerson * persons).toFixed(2);
  $("confirm").disabled = ticked.length === 0 || persons < 1;
}

// ---------- STEP 6b, the GOOGLE MAPS version (only if the exam gives you an API key) ----------
// 1. In index.ejs, replace the two Leaflet lines with:
//    <script src="https://maps.googleapis.com/maps/api/js?key=YOUR_KEY"></script>
// 2. Replace the body of showMap with:
//    var map = new google.maps.Map($("map"), { center: { lat: 34.1, lng: 35.7 }, zoom: 9 });
//    areas.forEach(function (a) {
//      var marker = new google.maps.Marker({ position: { lat: a.lat, lng: a.lng }, map: map, title: a.location });
//      marker.addListener("click", function () { loadArea(a.id); });
//    });
