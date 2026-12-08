# 05 – A JSON API, called with fetch and with jQuery

```bash
npm install
node app.js
```

Open http://localhost:3000 for the fetch version, and http://localhost:3000/jquery.html for the jQuery version. The server only ever sends **JSON**, and the browser builds the page.

| Route | Answer |
| --- | --- |
| `GET /api/tasks?q=...` | an array of `{id, title, done}` |
| `POST /api/tasks` with JSON `{title}` | 201 + the new task, or 400 + `{error}` |
| `POST /api/tasks/:id/toggle` | the task with `done` flipped, or 404 + `{error}` |
| `DELETE /api/tasks/:id` | `{ok: true}`, or 404 + `{error}` |

**Server:** `readTasks(callback)` / `writeTasks(tasks, callback)` are the Lab 7 `readList` idea, on a JSON file: `JSON.parse` to read, `JSON.stringify` to write. `express.json()` fills `req.body` from a JSON body. `res.json(x)` sets the type and stringifies.

**fetch vs jQuery** (`public/app.js` vs `public/app-jquery.js`):

| fetch | jQuery |
| --- | --- |
| `window.onload = function () {...}` | `$(function () {...})` |
| `fetch(url).then(r => r.json()).then(data => ...)` | `$.ajax({ url, success: function (data) {...} })` |
| `?q=` + `encodeURIComponent(q)` | `data: { q: q }` |
| `{ method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(obj) }` | `method: "POST", contentType: "application/json", data: JSON.stringify(obj)` |
| `if (!response.ok)` / `data.error` | `error: function (xhr) {...}`, with `xhr.responseJSON.error` |
| `createElement` + `textContent` + `appendChild` | `$("<li>", { text: ... }).appendTo(list)` |
| `this.getAttribute("data-id")` | `$(this).attr("data-id")` |

**Traps:** `event.preventDefault()` in a submit handler, or the page reloads. Use `textContent` (or `text:`) for user text, never `innerHTML`. The jQuery page needs internet for the jQuery CDN.
