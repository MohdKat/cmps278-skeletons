# CMPS 278 skeletons

```
labs/             the answers: complete, working apps (your open-book reference)
test-templates/   the same apps with the routes emptied (practice)
GUIDE.md          how to use both without getting lost: start here
```

| Name (in both folders) | What it is | Closest to |
| --- | --- | --- |
| `01-mongo-crud` | Express + EJS + MongoDB: list, search, filter, create, details, edit, delete, 404 | **The exam**, Lab 8 |
| `02-mongo-crud-upload` | 01 + one photo per item (multer). Upload lines are marked `UPLOAD` | Lab 9 |
| `03-mysql-crud` | The same app on MySQL (mysql2, `?` placeholders) | Lab 10 |
| `04-cookies-sessions` | Cookie preference, session login/logout, a per-user list, one-time messages | The practice set |
| `05-json-api-ajax` | An Express JSON API on a file (fs), with pages using fetch and jQuery | Labs 6 and 7 |

## Running one

```bash
cd labs/01-mongo-crud            # or test-templates/01-mongo-crud
npm install
MONGO_URL="mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/skeleton?retryWrites=true&w=majority" node app.js
```

Open http://localhost:3000. Each folder's README has its own run line.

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

Never commit `node_modules/`, `uploads/` or your connection string.
