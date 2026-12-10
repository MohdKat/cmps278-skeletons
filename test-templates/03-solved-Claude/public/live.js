// Refreshes the bars on a pet's page every 5 seconds, without reloading (AJAX).
window.onload = function () {
  var page = document.getElementById("pet");
  if (!page) return;
  var id = page.getAttribute("data-id");                 // written by the server

  setInterval(function () {
    fetch("/api/pets/" + id)                             // GET the needs as JSON
      .then(function (response) { return response.json(); })
      .then(function (needs) {
        if (needs.error) return;                          // released in another tab
        ["hunger", "energy", "happiness"].forEach(function (k) {
          document.getElementById(k).value = needs[k];               // the bar
          document.getElementById(k + "-num").textContent = needs[k]; // the number
        });
        document.getElementById("mood").textContent = needs.mood;
      });
  }, 5000);
};
