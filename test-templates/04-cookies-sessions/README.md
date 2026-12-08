# Test template 04 – Cookies and sessions (practice)

The same app as `labs/04-cookies-sessions`, with the **route bodies removed**. Everything else is done.

```bash
npm install
node app.js
```

Fill in from top to bottom, restarting `node` after each one:

| Order | Route | It works when |
| --- | --- | --- |
| 1 | `GET /` | the visit counter goes up on each refresh (DevTools → Application → Cookies shows `visits`) |
| 2 | `GET /login` | the form shows |
| 3 | `POST /login` | a bad name gives the error; a good one says Welcome and shows "Hi, name" in the header |
| 4 | `POST /logout` | the header shows "Log in" again and the `sid` cookie is gone |
| 5 | `POST /notes` | logged out, it sends you to /login; logged in, the note appears |
| 6 | `POST /notes/clear` | the list empties |
| 7 | `GET /settings` | the radio buttons show, with the current theme checked |
| 8 | `POST /settings` | the page turns dark, and stays dark after a server restart (it's a cookie) |
| 9 | `POST /settings/reset` | back to light |

A route you haven't filled in yet **never answers**, so its page spins forever. That's expected.
Check each route against the same file in `labs/` **after** you've tried it.
To start over: `git checkout test-templates/04-cookies-sessions` (from the repo root) resets this folder to blank.
