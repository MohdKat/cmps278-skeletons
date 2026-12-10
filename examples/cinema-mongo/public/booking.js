// =====================================================================
// STEP 6 - THE BROWSER: the seat plan by AJAX, and the live total
// The three questions (EXAM-METHOD.md, section 4):
//   WHEN?  a click on a showing button
//   WHAT?  GET /api/showings/:id/seats  (only the server knows which seats are taken)
//   WHERE? the empty <div id="seats"> INSIDE the form, so the checkboxes are submitted
// The total needs NO fetch: the prices came with the seats, the children are in the page.
// =====================================================================
const seatsBox = document.querySelector('#seats');
const info = document.querySelector('#showing-info');
const hidden = document.querySelector('#showingId');
const children = document.querySelector('#children');
const totalEl = document.querySelector('#total');
const confirmBtn = document.querySelector('#confirm');
let discount = 3;

// 6a: WHEN - one click handler per showing button
document.querySelectorAll('.showing-btn').forEach(function (btn) {
  btn.addEventListener('click', function () {
    document.querySelectorAll('.showing-btn').forEach(function (b) { b.classList.remove('active'); });
    btn.classList.add('active');
    loadShowing(btn.getAttribute('data-id'));
  });
});

// 6b: WHAT - ask the server
async function loadShowing(id) {
  info.textContent = 'Loading…';
  seatsBox.innerHTML = '';
  try {
    const res = await fetch('/api/showings/' + id + '/seats');
    const data = await res.json();
    if (!res.ok) { info.textContent = data.error; hidden.value = ''; updateTotal(); return; }
    hidden.value = data.showing.id;
    discount = data.childDiscount;
    info.textContent = data.showing.title + ' · ' + data.showing.hall + ' · ' + data.showing.date + ' at ' + data.showing.time;
    renderSeats(data.rows);
  } catch (err) {
    info.textContent = 'Could not load the seats.';
  }
  updateTotal();
}

// 6c: WHERE - one checkbox per seat, disabled when taken
function renderSeats(rows) {
  const screen = document.createElement('div');
  screen.className = 'screen';
  screen.textContent = 'SCREEN';
  seatsBox.appendChild(screen);

  rows.forEach(function (r) {
    const line = document.createElement('div');
    line.className = 'seat-row';
    const label = document.createElement('b');
    label.textContent = r.row;
    line.appendChild(label);

    r.seats.forEach(function (s) {
      const box = document.createElement('label');
      box.className = 'seat' + (s.available ? '' : ' taken');
      box.title = s.available ? '$' + s.price : 'Already booked';

      const input = document.createElement('input');
      input.type = 'checkbox';
      input.name = 'seats';                 // the POST receives seats=C4&seats=C5
      input.value = s.seat;
      input.dataset.price = s.price;
      input.disabled = !s.available;        // "shown but not selectable"
      input.addEventListener('change', updateTotal);

      box.appendChild(input);
      box.appendChild(document.createTextNode(s.seat));
      line.appendChild(box);
    });
    seatsBox.appendChild(line);
  });
}

// 6d: the live total (plain JS, no fetch). The server recomputes it in STEP 7.
function updateTotal() {
  const picked = seatsBox.querySelectorAll('input[name="seats"]:checked');
  let total = 0;
  picked.forEach(function (i) { total += Number(i.dataset.price); });
  const kids = Math.max(0, parseInt(children.value, 10) || 0);
  total -= discount * Math.min(kids, picked.length);
  totalEl.textContent = '$' + total.toFixed(2);
  confirmBtn.disabled = picked.length === 0 || !hidden.value || kids > picked.length;
  confirmBtn.title = kids > picked.length ? 'More children than seats' : '';
}

children.addEventListener('input', updateTotal);
children.addEventListener('change', updateTotal);

// after a failed submit, reopen the showing that was chosen
const selected = document.querySelector('#booking').getAttribute('data-selected');
if (selected) {
  const btn = document.querySelector('.showing-btn[data-id="' + selected + '"]');
  if (btn) btn.click();
}
