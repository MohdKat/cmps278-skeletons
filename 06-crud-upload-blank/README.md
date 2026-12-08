# 06 – Blank CRUD + photo (practice)

`02-mongo-crud-upload` with the **route bodies removed**. Everything else is done:
requires, paths, multer, the model, `validate`, `fields`, `findItem`, `showForm`,
`deleteFile`, the views, the 404 page and the database connection.

```bash
npm install
MONGO_URL="your Atlas string" node app.js
```

Fill in the routes **from top to bottom**, restarting after each one. Each route has numbered hints.
A route you haven't filled in yet **never answers**, so its page spins forever. That's expected.

| Order | Route | Test it with |
| --- | --- | --- |
| 1 | `GET /` | the list loads (empty at first) |
| 2 | `GET /items/new` | the form shows |
| 3 | `POST /items` | an empty submit shows the errors; a good one redirects (spins until step 4) |
| 4 | `GET /items/:id` | the details page with the photo; `/items/abc` gives 404 |
| 5 | `GET /items/:id/edit` | the form, filled in, with the current photo |
| 6 | `POST /items/:id/edit` | change a field; then change the photo (the old file must disappear from `uploads/`) |
| 7 | `POST /items/:id/delete` | the item and its file are gone |

To check your work, compare with `02-mongo-crud-upload/app.js`, **after** you've tried.
To practise again, `git checkout 06-crud-upload-blank/app.js` resets it to blank.
