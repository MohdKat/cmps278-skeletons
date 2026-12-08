# Test template 01 – CRUD with MongoDB (practice)

The same app as `labs/01-mongo-crud`, with the **route bodies removed**. Everything else is done.

```bash
npm install
MONGO_URL="your Atlas string" node app.js
```

Fill in from top to bottom, restarting `node` after each one:

| Order | Route | It works when |
| --- | --- | --- |
| 1 | `GET /` | the list shows the 2 seeded items; `?q=usb` and `?category=Books` filter it |
| 2 | `GET /items/new` | the empty form shows |
| 3 | `POST /items` | an empty submit shows the errors and keeps your typing; a good one redirects (spins until the next step) |
| 4 | `GET /items/:id` | the details page; `/items/abc` gives the 404 page |
| 5 | `GET /items/:id/edit` | the form, filled in |
| 6 | `POST /items/:id/edit` | change a field: it's saved and you land on the item |
| 7 | `POST /items/:id/delete` | the item is gone from the list |

A route you haven't filled in yet **never answers**, so its page spins forever. That's expected.
Check each route against the same file in `labs/` **after** you've tried it.
To start over: `git checkout test-templates/01-mongo-crud` (from the repo root) resets this folder to blank.
