# Cedar Cinemas mock final: model answer (MongoDB)

```bash
npm install
MONGO_URL="mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/cinema?retryWrites=true&w=majority" node app.js
```

http://localhost:3000 (public) · http://localhost:3000/admin (staff). The first run seeds 3 showings (one in the past, hidden) and 1 booking (which locks "Cedar Story").

| The paper | Where |
| --- | --- |
| Upcoming showings, ordered, past ones hidden | `upcomingShowings()` + `hasPassed()`, STEP 4 |
| 1. Seat plan by AJAX, booked seats not selectable | `GET /api/showings/:id/seats` (STEP 5) → `loadShowing()` → `renderSeats()` (`disabled`) in `public/booking.js` |
| 2. Seat prices (A–B $6, C–E $8, +$2 Fri/Sat) | `seatPrice()` + `isFriSat()`, STEP 2 |
| 3. Email, children ($3 off, not more than seats), live total, confirm | `updateTotal()` (no fetch) in the page; `POST /bookings` checks it all again and computes the total itself |
| 4. Save + confirmation | `Booking.create` → `GET /bookings/:id` |
| 5. Email remembered 30 days, "clear it" | `res.cookie('email', …, { maxAge: 30 * DAY })` in `POST /bookings`; `savedEmail()`; `POST /email/forget` |
| Backend: CRUD on showings, no login | `/admin` routes: labs/01 with `Item` → `Showing` (`validate`, `showForm`, `findShowing`) |
| A showing with bookings: no delete, only the title can change | `hasBookings()` → 403; the form disables hall/date/time |
| Its bookings on the details page | `showDetails()` → `admin/show.ejs` |

What changed from `labs/06-booking-mongo`: no map (a list of buttons), seats instead of time slots, the price per seat instead of per person, the cookie holds an email, and the staff CRUD is on **showings** instead of bookings, with a different lock rule.
