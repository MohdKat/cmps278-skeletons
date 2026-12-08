# 04 – Cookies and sessions

```bash
npm install
node app.js
```

| | Cookie | Session |
| --- | --- | --- |
| Lives in | the **browser** | the **server** (the browser holds only its id, cookie `sid`) |
| The user can | read and change it | do nothing to it |
| Use it for | preferences (theme, language), "remember me" | who is logged in, carts, scores, anything that must not be edited |
| Write | `res.cookie('theme', 'dark', { maxAge: 30 * DAY, httpOnly: true })` | `req.session.username = name` |
| Read | `req.cookies.theme` (signed: `req.signedCookies.x`) | `req.session.username` |
| Delete | `res.clearCookie('theme')` | `req.session.destroy(cb)` + `res.clearCookie('sid')` |

**Patterns in `app.js`:**
- `res.locals.username` / `res.locals.theme` in one middleware, so every view has them without passing them in each render.
- `flash()` / `takeMsg()`: a message shown once, across a redirect.
- `requireLogin`: a middleware you put in front of routes, as in `app.post('/notes', requireLogin, ...)`.
- `req.session.regenerate(...)` on login, so the user gets a new session id.
- A list in the session: `req.session.notes = req.session.notes || []; req.session.notes.push(x)`. That's the cart pattern.
- A whitelist on every cookie value: `THEMES.includes(req.cookies.theme) ? ... : 'light'`.

**Traps:**
- `maxAge` is in **milliseconds**.
- `res.cookie` must come **before** `res.render` / `res.redirect`, because headers go first.
- `clearCookie` needs the same name (and path) the cookie was set with.
- The session is lost when the server restarts, because MemoryStore keeps it in RAM.
