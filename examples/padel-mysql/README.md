# Padel reservations: reference solution (CMPS 278 final, Spring 2024/2025)

```bash
mysql -u student -pstudent < schema.sql      # once: tables + 4 play areas
npm install
DB_USER=student DB_PASS=student node app.js  # http://localhost:3000
mysqldump -u student -pstudent --databases padel > padel.sql   # for the submission
```

| Spec | Where |
| --- | --- |
| Name + "welcome back" on this computer, change the name | `clientName` cookie (1 year) set in `POST /reservations`; `GET /`; `POST /name/forget` |
| Play areas on a map, select by clicking | `public/booking.js` `loadAreas()` + `showMap()` (Leaflet: no API key) |
| Courts + slots fetched by AJAX | `GET /api/areas/:id/slots?date=` → `loadArea()` → `renderCourts()` |
| Unavailable slots shown but not reservable | `available: false` → `<input disabled>` + `.taken`; the server checks again |
| Prices (weekday/weekend, time of day) | `hourlyRate()` / `slotPrice()` in `app.js` (a 30-min slot = half the hourly rate, per person) |
| Persons → total, confirm, save | `updateTotal()` in the page; `POST /reservations` recomputes the total and does the INSERTs |
| Backend CRUD, no login, past ones locked | `/admin` routes; `findReservation()` sets `past`; edit and delete answer 403 for past ones |
