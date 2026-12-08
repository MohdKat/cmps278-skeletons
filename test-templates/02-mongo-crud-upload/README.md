# Test template 02 – CRUD with MongoDB + a photo (practice)

The same app as `labs/02-mongo-crud-upload`, with the **route bodies removed**. Everything else is done.

```bash
npm install
MONGO_URL="your Atlas string" node app.js
```

Fill in from top to bottom, restarting `node` after each one:

| Order | Route | It works when |
| --- | --- | --- |
| 1 | `GET /` | the list loads (empty at first) |
| 2 | `GET /items/new` | the form shows, with a file input |
| 3 | `POST /items` | an empty submit shows the errors (including "Choose a photo"); a .txt is refused and is NOT left in `uploads/` |
| 4 | `GET /items/:id` | the details page with the photo; `/items/abc` gives 404 |
| 5 | `GET /items/:id/edit` | the form, filled in, with the current photo |
| 6 | `POST /items/:id/edit` | change a field; then change the photo: the old file disappears from `uploads/` |
| 7 | `POST /items/:id/delete` | the item AND its file are gone |

A route you haven't filled in yet **never answers**, so its page spins forever. That's expected.
Check each route against the same file in `labs/` **after** you've tried it.
To start over: `git checkout test-templates/02-mongo-crud-upload` (from the repo root) resets this folder to blank.
