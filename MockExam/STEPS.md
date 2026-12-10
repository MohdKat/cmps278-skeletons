# 06 – Booking skeleton: the steps

**For exams shaped like this:** *pick a place (often on a map) → AJAX loads what can be booked there → tick some → a quantity → a price → confirm → save → welcome the visitor back next time; staff can do CRUD on the bookings, but past ones are locked.*

The worked example is the **Padel paper** (CMPS 278 final, Spring 2024/2025). It runs as is:

```bash
npm install
MONGO_URL="mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/padel?retryWrites=true&w=majority" node app.js
```

Open http://localhost:3000 (public) and http://localhost:3000/admin (staff).

**In the exam:** copy this folder, run it **unchanged** first, then go through the steps **in order**, restarting and testing after each one. Every section of `app.js`, `public/booking.js` and `views/index.ejs` is marked `STEP n`, and the lines you change are marked `VARIABLE`.

---

## STEP 1: the data (`app.js`) · 10 min

**Fixed:** two collections. The exam's "details" table lives **inside** its parent as an array, so there's no JOIN.

| The exam's tables | This skeleton | Another exam, for example |
| --- | --- | --- |
| Place + its units | `Area { areaId, location, lat, lng, courts: [ids] }` | cinema: hall + screens · restaurant: branch + tables |
| Booking main + details | `Reservation { clientName, date, persons, total, slots: [{ courtId, location, time }] }` | seats of a showing · table + time · room + nights |

**VARIABLE:** the field names, and the seed data in `seedIfEmpty()`.
**Test:** "Seeded …" in the terminal, and the documents in Atlas.

## STEP 2: the rules (`app.js`) · 10 min

**Fixed:** keep the four function **names**: `scheduleFor(date)` (what can be booked that day), `slotPrice(date, option)` (the price of **one** option for **one** person), `takenOn(date)` (what's already booked), `hasStarted`.
**VARIABLE:** their **bodies**. This is the exam's business logic:
- the opening hours or the list of options (`scheduleFor`);
- the price table (`hourlyRate` / `slotPrice`). Watch the units: "per hour" against "per 30-minute slot";
- weekday vs weekend (`isWeekend`).

**Test:** `GET /api/areas/1/slots?date=YYYY-MM-DD` in the browser, and check the times and prices in the JSON.

## STEP 3: the cookie "welcome back" (`app.js` + `index.ejs`) · 5 min

**Fixed:** STEP 7 sets `clientName` (one year) after a booking. `GET /` reads it through `rememberedName()`, which never trusts a cookie. "Not you?" → `POST /name/forget` → `clearCookie`.
**VARIABLE:** the cookie's name and the greeting text.
**Test:** book once, then reload `/` and see "Welcome back, …". Click "Not you?" and it's gone (DevTools → Application → Cookies).

## STEP 4: the public page (`views/index.ejs`) · 10 min

**Fixed:** the whole booking is **one `<form method="POST" action="/reservations">`**. `booking.js` fills the empty `#areas` and `#courts` boxes inside it.
**VARIABLE:** the headings, and the fields (name, date, persons). Keep each `name="…"` in step with STEP 7.

## STEP 5: the JSON routes (`app.js`) · 10 min

**Fixed:** the server only sends **data** (`res.json`), and the browser builds the HTML. Errors are `res.status(4xx).json({ error })`.
- `GET /api/areas` → `[{ id, location, lat, lng }]` for the map.
- `GET /api/areas/:id/slots?date=` → `{ area, courts: [{ courtId, slots: [{ time, price, available }] }] }`.

**VARIABLE:** the field names. Keep the shape (place → units → options with `available`), because `booking.js` depends on it.

## STEP 6: the browser (`public/booking.js`) · 20 min

| Part | Does | VARIABLE |
| --- | --- | --- |
| **6a** `loadAreas()` | `fetch('/api/areas')` → a marker + a button per place | the label text |
| **6b** `showMap()` | Leaflet map (no key). The **Google Maps** version is at the bottom of the file, if the exam gives a key | the centre and zoom |
| **6c** `loadArea(id)` + `renderCourts()` | `fetch` the options → one checkbox each, `name="slots"`, `value="unitId\|option"`, **`disabled` when taken** | the labels |
| **6d** `updateTotal()` | the ticked prices × persons, shown live; Confirm enabled once something is ticked | the formula, if the price isn't "× persons" |

**Test:** click a marker and the checkboxes appear, taken ones greyed out. Tick some and change persons, and the total changes.

## STEP 7: save a booking (`app.js`, `POST /reservations`) · 15 min

**Fixed:** check **everything again on the server**: the name, the date, the quantity, and that each picked option exists and is still free. Compute the **price on the server**, never from the browser. Then `Reservation.create(...)`, set the cookie (STEP 3), and redirect to the confirmation.
**VARIABLE:** the rules (name pattern, quantity range), and how a checkbox value `"unitId|option"` is split.
**Test:** an empty submit shows the errors with your typing kept. Booking a taken slot (two tabs) is refused. A good booking lands on the confirmation with the right total.

## STEP 8: staff CRUD with locked past bookings (`app.js`, `/admin`) · 15 min

**Fixed:** `labs/01`'s CRUD: list, details, edit, delete. **Create = the public page.** `isPast(r)` locks past bookings, so edit and delete answer **403** with a message, and the views hide the buttons.
**VARIABLE:** what staff may edit (here: the name and persons, with the total recalculated).
**Test:** edit and delete a future booking. For a past one (change its `date` in Atlas to yesterday), the buttons are gone and the URLs answer 403.

## STEP 9: 404, connect, listen · fixed

---

## If the exam says… → change

| The exam says | Change |
| --- | --- |
| "Use MySQL" | Copy the same app from `examples/padel-mysql` (the JOIN for availability is in `areaSlots()`). Submit `mysqldump … > db.sql` |
| "No map, a list / dropdown of places" | Delete STEP 6b and keep the buttons |
| "Google Map" and they give a key | The bottom of `booking.js` |
| Seats instead of time slots | `scheduleFor` returns seat labels (`A1`…`H10`), and `slotPrice` gives a price by row |
| Nights in a hotel | Options = dates between check-in and check-out; price per night × rooms |
| "Price per booking, not per person" | `updateTotal` and STEP 7: drop the `× persons` |
| "Users must log in" | Add `express-session` + `requireLogin` from `labs/04`, and store `owner` on each booking (see the owners section of the guide) |
| "Cancel instead of delete" | Add `cancelled: Boolean`, and replace delete with a "change one field" route (the claim pattern) |
