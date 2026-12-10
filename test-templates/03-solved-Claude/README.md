# Test template 03 – CRUD with MySQL (practice)

The same app as `labs/03-mysql-crud`, with the **route bodies removed**. Everything else is done.

```bash
mysql -u student -pstudent < schema.sql     # once
npm install
DB_USER=student DB_PASS=student node app.js
```

Fill in from top to bottom, restarting `node` after each one:

| Order | Route | It works when |
| --- | --- | --- |
| 1 | `GET /` | the 2 rows from schema.sql show; `?q=usb` and `?category=Books` filter them |
| 2 | `GET /items/new` | the empty form shows |
| 3 | `POST /items` | errors keep your typing; a good one redirects to `/items/<new id>` |
| 4 | `GET /items/:id` | the details page; `/items/abc` and `/items/9999` give 404 |
| 5 | `GET /items/:id/edit` | the form, filled in |
| 6 | `POST /items/:id/edit` | the change is saved (check with `SELECT * FROM items` too) |
| 7 | `POST /items/:id/delete` | the row is gone |

A route you haven't filled in yet **never answers**, so its page spins forever. That's expected.
Check each route against the same file in `labs/` **after** you've tried it.
To start over: `git checkout test-templates/03-mysql-crud` (from the repo root) resets this folder to blank.
