# Test template 05 – JSON API + fetch / jQuery (practice)

The same app as `labs/05-json-api-ajax`, with the **route bodies removed**. Everything else is done.

```bash
npm install
node app.js
```

Fill in from top to bottom, restarting `node` after each one:

| Order | Route | It works when |
| --- | --- | --- |
| 1 | `GET /api/tasks` | open `localhost:3000/api/tasks` in the browser: the JSON array; `?q=lab` filters it |
| 2 | `POST /api/tasks` | test it from the page once `addTask` is done |
| 3 | `POST /api/tasks/:id/toggle` | from the page, once `toggleTask` is done |
| 4 | `DELETE /api/tasks/:id` | from the page, once `deleteTask` is done |
| 5 | `public/app.js` | fill `loadTasks` and `render` first (the list appears), then `addTask`, `toggleTask`, `deleteTask` |
| 6 | `public/app-jquery.js` | the same five functions with jQuery; open `/jquery.html` |

A route you haven't filled in yet **never answers**, so its page spins forever. That's expected.
Check each route against the same file in `labs/` **after** you've tried it.
To start over: `git checkout test-templates/05-json-api-ajax` (from the repo root) resets this folder to blank.
