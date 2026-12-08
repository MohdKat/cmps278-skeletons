# CMPS 278 skeletons

Small working apps, one per pattern from the course. Each one runs as it is.
To use one, copy its folder and change every line marked `CHANGE`.

| Folder | What it is | Use it for |
| --- | --- | --- |
| `01-mongo-crud` | Express + EJS + MongoDB: list, search, filter, create, details, edit, delete, 404 | **The exam app.** Lab 8 |
| `02-mongo-crud-upload` | 01 + one photo per item (multer). New lines are marked `UPLOAD` | Lab 9 |
| `03-mysql-crud` | The same app on MySQL (mysql2, `?` placeholders) | Lab 10 |
| `04-cookies-sessions` | Cookie preference, session login/logout, a per-user list, one-time messages | The practice set |
| `05-json-api-ajax` | An Express JSON API on a file (fs), and a page that calls it with fetch and with jQuery | Labs 6 and 7 |
| `06-crud-upload-blank` | 02 with **empty routes** and numbered hints; all the setup and helpers done | Practice: write the routes yourself |

## Running one

```bash
cd 01-mongo-crud
npm install
MONGO_URL="mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/skeleton?retryWrites=true&w=majority" node app.js
```

Open http://localhost:3000. Each folder's README has its own run line.

## Adapting one (the exam recipe)

1. Copy the folder and give it the new name. Run it once **before** changing anything.
2. Change things in this order, restarting after each step:
   1. the **model** (the fields) and the lists of choices (`CATEGORIES`...)
   2. `validate()` and `fields()`
   3. `views/form.ejs`: one input per field. Copy the input type you need from the examples there.
   4. `views/show.ejs` and the card in `views/index.ejs`
   5. the URLs: search and replace `/items` with your own, such as `/books`
3. Delete what the spec doesn't ask for. A missing feature costs less than a broken one.

## Never commit

`node_modules/`, `uploads/` and your connection string. The `.gitignore` handles the first two.
Pass the string with `MONGO_URL="..."` on the command line, never in `app.js`.

## My mistakes list (read before the exam)

- `!==` and `===`, never `!===`. It's `function`, not `functon`. `for (var i = 0; ...)` needs the `= 0`.
- EJS: `<%= x %>` **prints**; `<% %>` runs code and prints nothing. A ternary you want to see always needs `<%=`.
- `<% items.forEach(function (x) { %>` closes with `<% }); %>`.
- Every `res.render('view', {...})` passes **every** variable the view uses. Each render starts empty.
- Mongo operators sit inside a field: `{ revealAt: { $lte: now } }`, never `{ $lte: now }`.
- `res.render` shows a page; `res.redirect` sends the browser to a URL; `res.send` sends text. Answer **once** per request.
- `/items/new` comes **before** `/items/:id`.
- An attribute value goes in its attribute: `class="<%= ... %>"`, `href="/items/<%= item._id %>"`. `selected` and `checked` stand alone.
- Server code (`app.js`) logs in the **terminal**. Browser code (`public/*.js`) logs in **DevTools**.
- `app.js` never goes in `public/`. Restart `node` after changing server code.
