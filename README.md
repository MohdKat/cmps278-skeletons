# CMPS 278 skeletons

```
labs/             the answers: complete, working apps (your open-book reference)
test-templates/   the same apps with the routes emptied (practice)
examples/         full worked solutions (padel-mysql: the Padel past final on MySQL; cinema-mongo: the mock final)
GUIDE.md          how to use all of it without getting lost: start here
EXAM-METHOD.md    exam day: how to read the paper, what each keyword means, the build order, AJAX
```

| Name (in both folders) | What it is | Closest to |
| --- | --- | --- |
| `01-mongo-crud` | Express + EJS + MongoDB: list, search, filter, create, details, edit, delete, 404 | **The exam**, Lab 8 |
| `02-mongo-crud-upload` | 01 + one photo per item (multer). Upload lines are marked `UPLOAD` | Lab 9 |
| `03-mysql-crud` | The same app on MySQL (mysql2, `?` placeholders) | Lab 10 |
| `04-cookies-sessions` | Cookie preference, session login/logout, a per-user list, one-time messages | The practice set |
| `05-json-api-ajax` | An Express JSON API on a file (fs), with pages using fetch and jQuery | Labs 6 and 7 |
| `06-booking-mongo` (labs/ only) | **Exam-style booking app**: map → AJAX options → total → save → cookie "welcome back" → staff CRUD with past ones locked. Every section marked `STEP n`; read its `STEPS.md` | **The Padel past final** and exams like it |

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
