# How to read an exam and turn it into code

Worked on the **Padel paper** (CMPS 278 final, Spring 2024/2025: Frontend 60, Backend 40). Use the same method on any paper.

---

## 0. The first 10 minutes: read everything, write no code

1. **Read the whole paper once**, start to finish, without stopping (3 min). The schema and the submission rules are at the **end**, and they change how you build page 1.
2. **Read it again with a pen**, and underline the words from the table in section 1 (4 min).
3. **Write the checklist** as a comment at the top of `app.js`, one line per requirement, each with its STEP number (3 min). Example: `// [ ] welcome back + change name -> STEP 3 (cookie)`.
4. Copy the skeleton and **run it unchanged** before you change anything.

After that, build **one requirement at a time**, in the order of section 3, and run after each one. Tick the checklist as you go: it is your progress bar, and it stops you forgetting a small requirement worth points.

---

## 1. The keywords: what each word in a paper means in code

### Data

| The paper says | It means | Where |
| --- | --- | --- |
| "You may use the following database schema", a list of names with fields | the models | STEP 1 |
| "(you choose the appropriate type)" | your choice. Dates as `'YYYY-MM-DD'` strings and times as `'HH:MM'`: they compare and sort correctly as text | STEP 1 |
| a "Details" table, "one or more", "for each" | many children per parent: an **array inside the parent** (Mongo) or a child table with a foreign key (MySQL) | STEP 1 |
| a schema field that no sentence mentions (Padel: *Reservation Date*) | **an input you must add yourself** (a date field) | STEP 4 |
| "You **may** use" | optional: a table whose content follows a fixed rule (Padel: *Time Slots*) can be **computed** instead of stored | STEP 2 |

### The page

| The paper says | It means | Where |
| --- | --- | --- |
| "Once the user opens the homepage" | `GET /` | STEP 4 |
| "specify", "enter", "choose", "select", "how many" | a form field: `input` text, `select`, checkbox, `input type="number"` | STEP 4 |
| "one **or more**" | **checkboxes** with the same `name` (one only = radio or select) | STEP 6c |
| "see", "show", "display", "list" | `res.render` with data, or built by AJAX if one of the AJAX words is there too | STEP 4 / 6 |
| "confirm", "save", "submit", "reserve", "book" | a `POST` route + `create` + redirect | STEP 7 |
| "basic styling is enough" | don't touch the CSS | — |

### AJAX and maps

| The paper says | It means | Where |
| --- | --- | --- |
| "fetched via an AJAX request", "without reloading", "dynamically", "asynchronously" | a **JSON route** + **fetch** in the page | STEP 5 + 6 |
| "automatically displayed" **after a user action** (click, select, change) | the same: AJAX | STEP 6 |
| "calculate and show" from things already on the page (a price, a quantity) | **plain JS, no fetch** | STEP 6d |
| "Google Map", "on a map", "by clicking on the map" | markers from the JSON route; clicking a marker = the trigger | STEP 6a/6b |
| none of these words | **no AJAX**: a normal form + `res.render` is simpler and gets full marks | — |

### Memory

| The paper says | It means | Where |
| --- | --- | --- |
| "next visit", "using this computer", "remember", "welcome back" | a **persistent cookie** (`maxAge`) | STEP 3 |
| "until the browser is closed" | a cookie **without** `maxAge` | labs/04 README |
| "change the name in case it was not them", "forget me", "not you?" | a `POST` route with `clearCookie` | STEP 3 |
| "logged in", "his/her own", "cart", "during the visit" | a **session** (`express-session`) | labs/04 |
| "no authentication is needed" | **no login, no session**: skip it | — |

### Rules

| The paper says | It means | Where |
| --- | --- | --- |
| prices, opening hours, "between X and Y", "weekdays / weekends" | helper functions, used **both** in the JSON route and in the POST | STEP 2 |
| "show … but disallow" | `disabled` in the page **and** a check on the server | STEP 6c + 7 |
| "past … can be neither updated nor deleted", "locked", "once X, cannot" | a guard: `if (isPast(r)) return res.status(403)…` + hide the buttons | STEP 8 |
| "required", "at least", "at most", "unique", "valid" | `validate()` → the form again with the errors | STEP 7 |

### Backend and submission

| The paper says | It means | Where |
| --- | --- | --- |
| "backend", "admin", "staff", "manage", "CRUD operations" | `/admin` list, show, edit, delete (labs/01) | STEP 8 |
| "upload", "photo", "image" | multer (labs/02) | — |
| "export your database in the form of a .sql file" | `mysqldump -u student -pstudent --databases NAME > NAME.sql` (MySQL only) | last 5 min |
| "a compressed file called …" | the zip name: get it exactly right | last 5 min |

### "For the sake of simplicity …"

**Underline every one.** They tell you what **not** to build. In Padel: *each location has only a single court* (one court per area is enough), *no need to process any payments* (just save), *no authentication is needed* (no login).

---

## 2. The Padel paper, sentence by sentence

| # | The paper | Keywords | What you build | Where |
| --- | --- | --- | --- | --- |
| 1 | "(s)he should specify his/her full name" | specify | `<input name="name">` in the booking form | STEP 4 |
| 2 | "and see all your play areas on a Google Map" | see, map | `GET /api/areas` (JSON) + one marker per area | STEP 5, 6a, 6b |
| 3 | "Select one of the play areas by clicking on the map. More info … automatically displayed (courts … timeslots) … fetched via an AJAX request" | clicking, automatically displayed, AJAX | `GET /api/areas/:id/slots?date=` + `loadArea()` → `renderCourts()` | STEP 5, 6c |
| 4 | "you may assume that each location has only a single court" | simplicity | `courts: [1]` per area | STEP 1 |
| 5 | "select one or more courts and, for each, … choose which timeslot(s)" | one or more | checkboxes `name="slots" value="court\|time"`; `slots: [...]` in the reservation | STEP 6c, 7 |
| 6 | "one timeslot is for 30 minutes and different timeslots have different prices" | 30 minutes, prices | the price of a slot = hourly rate ÷ 2 | STEP 2 |
| 7 | "show the unavailable timeslots but, somehow, disallow the user from reserving them" | show but disallow | `available: false` → `disabled`; the POST checks again | STEP 5, 6c, 7 |
| 8 | the schedule (weekdays $8 / $12, weekends $12 / $15) | weekdays, between | `isWeekend`, `scheduleFor`, `hourlyRate` | STEP 2 |
| 9 | "specify how many persons … calculate and show the total price and allow the user to confirm" | how many, calculate and show, confirm | number input; `updateTotal()` live in the page; the POST recomputes the price | STEP 6d, 7 |
| 10 | "no need to process any payments. Just save the reservation details" | simplicity, save | `Reservation.create` + a confirmation page | STEP 7 |
| 11 | "On the next visit, … welcome the user if a reservation has been previously done using this computer" | next visit, this computer | `res.cookie('clientName', name, { maxAge: YEAR })` **in the POST** (after a reservation); read in `GET /` | STEP 3 |
| 12 | "allow him/her to change the name in case it was not them" | change … not them | "Not you?" → `POST /name/forget` → `clearCookie` | STEP 3 |
| 13 | "no authentication is needed" | simplicity | no session | — |
| 14 | "apply any of the CRUD operations on any reservation" | CRUD | `/admin` list, show, edit, delete; create = the public page | STEP 8 |
| 15 | "past reservations can be neither updated nor deleted" | past, neither | `isPast(r)` → 403 + hide the buttons | STEP 8 |
| 16 | the schema | nouns + fields | `Area`, `Reservation` (details as an array) | STEP 1 |
| 17 | Submission | .sql, zip name | `mysqldump` if MySQL; `AUBnetAccount-FE.zip` | last 5 min |

Sentence 11 has a trap: the cookie is set **when the reservation is saved** ("if a reservation has been previously done"), not when the name is typed.

---

## 3. The order to build, and what each stage is worth

The paper gives only Frontend 60 / Backend 40. The split below is **my estimate**: 6 frontend pieces of about 10 each (name + map, AJAX slots, multi-select with prices and disabled slots, persons + total + confirm, save, welcome back), and the backend as CRUD about 30 + the past lock about 10.

| # | Min | Build | How | Total so far (estimate) |
| --- | --- | --- | --- | --- |
| 0 | 0–10 | read, checklist, copy the skeleton, run it | section 0 | 0 |
| 1 | 10–20 | the data | STEP 1, seed **one past and one future** record | 0 (everything needs it) |
| 2 | 20–35 | backend CRUD | STEP 8: it's labs/01 | ~30 |
| 3 | 35–40 | the past lock | STEP 8 `isPast` | **~40: the backend is done** |
| 4 | 40–55 | the public form + save, **the ugly way** (a plain `<select>` of areas, slots as checkboxes from a normal render) | STEP 4 + 7 | ~55 |
| 5 | 55–60 | welcome back + change name | STEP 3 | ~65 |
| 6 | 60–75 | the rules + the JSON route + AJAX slots with disabled ones | STEP 2, 5, 6c | ~85 |
| 7 | 75–80 | live total | STEP 6d | ~95 |
| 8 | 80–85 | the map | STEP 6b | ~100 |
| 9 | 85–90 | submission | `.sql` if MySQL, zip name | — |

**Two rules that protect your grade:**
- **Make it work the ugly way first, then upgrade.** A dropdown before the map; a page reload before AJAX. The plain version usually gets part of the marks. A half-finished AJAX gets nothing, and it can break the page that worked.
- **After the backend, jump to the create path (form → POST → save), not to EJS polishing.** Every frontend item hangs on it: the total, the cookie and the confirmation all need a saved reservation.

---

## 4. AJAX: how to know what to write

Every AJAX requirement is the same **three questions** (the 4 questions, for the browser):

| Question | Find it in the paper | Padel, sentence 3 |
| --- | --- | --- |
| **1. WHEN?** the trigger | the verb **before** "displayed": "by clicking", "when … changes", "as the user types" | clicking a marker (and changing the date) |
| **2. WHAT DATA?** what only the server knows | the nouns **after** "displayed", + what the server needs to find them | courts + timeslots, needs **the area id + the date** → `GET /api/areas/:id/slots?date=` |
| **3. WHERE?** the empty box it fills | you choose: an empty `<div id="...">` in the EJS | `<div id="courts"></div>` → one checkbox per slot |

**Does it need the server at all?** Ask: *does the answer depend on the database* (what's taken, what other people did)? Then **fetch**. *Is it arithmetic on what's already in the page?* Then **plain JS**.
- Padel slots → **fetch**: only the database knows what's taken.
- Padel total → **no fetch**: the prices came with the slots, and the number of persons is in the page.

**Build it in this order, and test each half separately:**
1. Write the **JSON route** and open it in the **address bar** (`localhost:3000/api/areas/1/slots?date=2026-12-14`). If the JSON is right, the server is finished.
2. Write the **JS**. If something breaks now, the bug is in the browser: **F12 → Console**, not the terminal.

**The whole pattern (fill in the CAPITALS):**

```js
// server (app.js): 2. WHAT DATA
app.get('/api/THINGS/:id', async (req, res) => {
  const list = await Model.find({ /* use req.params.id and req.query.x */ });
  res.json(list);                                    // data only, no HTML
});
```

```js
// browser (public/page.js, loaded at the bottom of the EJS)
// 1. WHEN
document.querySelector('#TRIGGER').addEventListener('EVENT', async () => {   // 'click', 'change', 'input'
  // 2. WHAT DATA
  const res = await fetch(`/api/THINGS/${ID}?x=${encodeURIComponent(VALUE)}`);
  const list = await res.json();
  // 3. WHERE: empty the box, then one element per item
  const box = document.querySelector('#CONTAINER');
  box.innerHTML = '';
  for (const item of list) {
    const el = document.createElement('div');
    el.textContent = item.FIELD;
    box.appendChild(el);
  }
});
```

If the paper says **jQuery**: `$('#TRIGGER').on('EVENT', () => $.getJSON(url, list => { ... }))`, as in labs/05.

**If the elements you build must be submitted with the form** (Padel's checkboxes), put the box **inside the `<form>`** and give each element a `name`: the browser sends them like any field.
