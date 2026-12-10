# How to use this repo without getting lost

## 1. The map

```
labs/             the ANSWERS: complete, working apps. Your open-book reference.
test-templates/   the SAME apps with the routes emptied. Practice.
```

Both folders hold the same five names. **`labs/X` is always the answer to `test-templates/X`.**

| Name | What it is | Closest to |
| --- | --- | --- |
| `01-mongo-crud` | List, search, filter, create, details, edit, delete, 404 on MongoDB | **The exam**, Lab 8 |
| `02-mongo-crud-upload` | 01 plus one photo per item (multer) | Lab 9 |
| `03-mysql-crud` | 01 on MySQL | Lab 10 |
| `04-cookies-sessions` | Cookie preference, login and logout, per-user list, one-time messages | The practice set |
| `05-json-api-ajax` | JSON API on a file, with a page using fetch and one using jQuery | Labs 6 and 7 |
| `06-booking-mongo` | Booking app: map, AJAX, total, cookie, staff CRUD with locked past bookings (labs/ only, follow its `STEPS.md`) | **The Padel past final** |

There are three ways to use it. Pick the one that matches what you're doing:
- **"How do I do X?"** → the lookup index (section 2)
- **"I want to practise"** → a test template (section 3)
- **"I'm doing a lab or the exam"** → copy a `labs/` folder and adapt it (section 4)

## 2. Lookup index: "I need to…"

| I need to… | Look in | Find |
| --- | --- | --- |
| show a list from the database | `labs/01` | `app.get('/'` and `views/index.ejs` |
| search by text | `labs/01` / `labs/03` | `$regex` / `LIKE ?` in `app.get('/'` |
| filter with a dropdown | `labs/01` | `category` in `app.get('/'` and the search form in `index.ejs` |
| keep what the user typed after an error | `labs/01` | `value="<%= item.title \|\| '' %>"` in `form.ejs` |
| a text / select / radio / number / checkbox / textarea input | `labs/01` | `views/form.ejs`, one of each |
| validate a form and show the errors | `labs/01` | `validate()`, `showForm()`, `<ul class="errors">` |
| create, then redirect | `labs/01` | `app.post('/items'` |
| a details page with a 404 for bad ids | `labs/01` | `findItem()` and `app.get('/items/:id'` |
| edit: a filled form, then save | `labs/01` | both `/items/:id/edit` routes |
| delete with a button | `labs/01` | `app.post('/items/:id/delete'` and the form in `show.ejs` |
| one header and footer on every page | `labs/01` | `views/partials/` and `<%- include(...) %>` |
| example data on start | `labs/01` | `seedIfEmpty()` |
| upload a photo | `labs/02` | every line marked `UPLOAD` |
| several photos | `labs/02` | its README, last section |
| the same thing in MySQL | `labs/03` | its README: the Mongo ↔ MySQL table |
| remember a preference | `labs/04` | `app.post('/settings'` (a cookie) |
| log in / log out | `labs/04` | `app.post('/login'`, `app.post('/logout'` |
| pages for logged-in users only | `labs/04` | `requireLogin` |
| a cart or per-user list | `labs/04` | `app.post('/notes'` |
| a message after a redirect | `labs/04` | `flash()` and `takeMsg()` |
| a value every view can see | `labs/04` | the `res.locals` middleware |
| a JSON API | `labs/05` | `app.js` |
| read and write a file with callbacks | `labs/05` | `readTasks()` / `writeTasks()` |
| fetch: GET, POST JSON, DELETE | `labs/05` | `public/app.js` |
| the same with jQuery | `labs/05` | `public/app-jquery.js` |
| build HTML from JavaScript | `labs/05` | `render()` in `public/app.js` |
| know which button was clicked | `labs/05` | `data-id` and `this.getAttribute(...)` |
| a map with clickable markers | `labs/06` | `showMap()` in `public/booking.js` (Google Maps version at its bottom) |
| AJAX that builds checkboxes, some disabled | `labs/06` | `loadArea()` + `renderCourts()` |
| a live total in the page | `labs/06` | `updateTotal()` |
| compute the price on the server | `labs/06` | `slotPrice()` + STEP 7 |
| lock past records (no edit, no delete) | `labs/06` | `isPast(r)` + the 403s in STEP 8 |
| remember a visitor without a login | `labs/06` | the `clientName` cookie, STEP 3 |
| records that belong to a user | this guide | section 8, "Owners" |
| a cookie that ends when the browser closes / lasts N days / only one path / signed | `labs/04` | its README, "Cookie options" |
| switch a cookie from persistent to session (or back), or delete a path-scoped one | `labs/04` | its README, "Switching one kind to another" |
| keep the login after the browser closes, or a "Remember me" box | `labs/04` | its README, "The session's own cookie" |

In VS Code, **Ctrl+P** opens a file by typing part of its name. **Ctrl+F** inside it finds the text in the right-hand column.

## 3. Practising with a test template

1. `cd test-templates/01-mongo-crud`, then `npm install`, then run it as its README says.
2. Open its README. The table gives the **order** of the routes and **how to test each one**.
3. Fill in **one** route, restart `node`, and test it exactly as the table says. Then move on to the next.
4. Stuck for more than 10 minutes? Open `labs/<same name>/app.js` at **the same route**, read it, close it, and write it yourself.
5. When all of them work, compare your whole file with `labs/`.
6. Reset and do it again, faster: `git checkout test-templates/01-mongo-crud`. If you want to keep an attempt, copy it out first: `cp -r test-templates/01-mongo-crud ~/cmps278/attempts/01-try1`.

**The goal:** test template 01 in under 45 minutes.

## 4. Adapting for a lab or the exam

1. **Copy, never edit `labs/` itself:**
   ```bash
   cp -r ~/cmps278/cmps278-skeletons/labs/02-mongo-crud-upload ~/cmps278/lab9/lostfound
   ```
2. `npm install`, and **run it once unchanged.** If it works, your setup is right before you've touched anything.
3. **Map the spec's fields to slots by input type:**

   | Slot in the skeleton | Input | Rename it to the spec field that is… |
   | --- | --- | --- |
   | `title` | text | any text (duplicate it for a second one) |
   | `category` + `CATEGORIES` | select | any dropdown: change the list |
   | `state` + `STATES` | radio | any "pick one of 2–4" |
   | `price` | number | any number |
   | `available` | checkbox | any yes/no |
   | `description` | textarea | any long text |

4. **One field at a time**, through its six places: model → `validate()` → `fields()` → `form.ejs` → `show.ejs` → the card in `index.ejs`. Restart and test after each field.
5. **URLs and text the spec names:** Ctrl+Shift+H with **Aa** (match case) and **ab** (whole word) turned on. Rename only what the spec actually names.
6. **Delete the unused slots:** Ctrl+Shift+F on the stem (`categor`, `price`, `availab`), delete each hit, restart, and let the errors point you to any leftovers.
7. **Then** the extras the spec asks for.

## 5. The exam: 2 hours

| Time | Do |
| --- | --- |
| 0:00–0:10 | Read the spec. Write each field next to its slot. Choose `labs/01` (Mongo) or `labs/03` (MySQL); `labs/02` if there's an upload |
| 0:10–0:20 | Copy, `npm install`, run it unchanged |
| 0:20–0:50 | The fields, one at a time, through the six places |
| 0:50–1:20 | The URLs and text from the spec, then the extra features |
| 1:20–1:45 | Test every route in the README order: the empty submit, the 404s, edit and delete |
| 1:45–2:00 | Nothing broken? Clean up and submit |

**A working app with a missing feature beats a broken app with everything.**

## 6. When you're lost

**Which file?**

| The problem is about… | File |
| --- | --- |
| what the server does with a request | `app.js` |
| what the page shows | `views/*.ejs` |
| how it looks | `public/style.css` |
| what the page does in the browser without reloading | `public/*.js` |

**Where's the error?** Server code → the **terminal**. EJS and render errors → the **browser page**. Browser JavaScript → **DevTools** (F12 → Console).

| You see | It means |
| --- | --- |
| `Cannot GET /x` | No route for that method and URL: a typo, GET vs POST, or you didn't restart |
| The page spins forever | The route never answers: it's empty, or a branch has no `res.…` |
| `x is not defined` (EJS) | That `res.render` didn't pass `x` |
| `Cannot set headers after they are sent` | You answered twice: a `return` is missing |
| `CastError` | `findById` got a malformed id: use `findItem` |
| `req.body` undefined or empty | `express.urlencoded` is missing, or it's a file form without `upload.single` |
| `req.file` undefined | `enctype` is missing, or the input's `name` doesn't match `upload.single('...')` |
| `unknown top level operator` | `{ $lte: x }` without its field: `{ field: { $lte: x } }` |
| `Failed to lookup view` | Wrong view name, or `node` was started from the wrong folder |
| `buffering timed out` / `ECONNREFUSED` | The database isn't reachable: the string, Atlas Network Access, or MySQL isn't started |
| `EADDRINUSE` | Another server is already on port 3000: Ctrl+C the old one |

## 7. Git cheat sheet

| Command | Does |
| --- | --- |
| `git pull` | get the newest version from GitHub |
| `git status` | show what you changed |
| `git checkout test-templates/01-mongo-crud` | reset a template to blank |
| `git add . && git commit -m "message" && git push` | save to GitHub |

Never commit `node_modules`, uploaded photos or your database string. The `.gitignore` handles the first two.

## 8. Owners: records that belong to a user

The rule is the same as `activities.pet_id` in Lab 10: **the child stores its parent's id.**

**Option A, a name from the session** (simplest; needs `express-session` + `requireLogin` from `labs/04`):

```js
// MongoDB: add  owner: String  to the model
await Item.create(Object.assign(fields(req.body), { owner: req.session.username }));        // create: stamp it
const items = await Item.find({ owner: req.session.username });                              // list: only mine
const item = await Item.findOne({ _id: req.params.id, owner: req.session.username });       // one: only if mine
```

```sql
-- MySQL: ALTER TABLE items ADD owner VARCHAR(20) NOT NULL;
INSERT INTO items (..., owner) VALUES (..., ?)          -- [..., req.session.username]
SELECT * FROM items WHERE owner = ?                     -- [req.session.username]
SELECT * FROM items WHERE id = ? AND owner = ?          -- [req.params.id, req.session.username]
```

**Option B, a `users` table/collection** (when users have more data: a password, an e-mail): each item stores `user_id` (MySQL: `FOREIGN KEY (user_id) REFERENCES users(id)`; MongoDB: `userId: mongoose.Schema.Types.ObjectId`), and every query adds `WHERE user_id = ?` / `{ userId: req.session.userId }`.

Not found **or not yours** → the same 404, so nobody can probe for other people's ids.
