# 01 – CRUD with MongoDB

```bash
npm install
MONGO_URL="your Atlas string, with a database name before the ?" node app.js
```

| Route | Does |
| --- | --- |
| `GET /` | List, newest first. `?q=` searches titles, `?category=` filters |
| `GET /items/new` | Empty form |
| `POST /items` | Invalid: 400 and the form again, with errors and what was typed. Valid: create, redirect to the item |
| `GET /items/:id` | Details. Bad or unknown id: 404 |
| `GET /items/:id/edit` | The form, filled in |
| `POST /items/:id/edit` | The same validation, then save and redirect |
| `POST /items/:id/delete` | Delete, then redirect to `/` |
| anything else | 404 page |

**Files:** `app.js` (everything on the server), `views/` (`index`, `form` for create and edit, `show`, `404`, and `partials/` for the shared header and footer), `public/style.css`.

**Patterns to copy:**
- `form.ejs` has one example of each input: text, select, radio, number, checkbox and textarea, each keeping its value.
- `showForm()` is the one place that renders the form, so no render can forget a variable.
- `findItem()` covers both kinds of bad id: malformed gives 404 (not a crash), and unknown gives 404.
- An unticked checkbox sends nothing, so `available: b.available === 'on'`.
- Deleting goes through a POST form, never a link.
