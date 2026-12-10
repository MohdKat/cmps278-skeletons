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

## Cookie options: every kind you can be asked for

```js
const DAY = 24 * 60 * 60 * 1000;   // maxAge is in MILLISECONDS
```

| The question says | Write | In DevTools → Application → Cookies |
| --- | --- | --- |
| "until the browser closes" = a **session cookie** | `res.cookie('theme', 'dark', { httpOnly: true, sameSite: 'lax' })`: **no `maxAge`, no `expires`** | Expires: `Session` |
| "remember for 30 days" = a **persistent cookie** | `res.cookie('theme', 'dark', { maxAge: 30 * DAY, httpOnly: true, sameSite: 'lax' })` | Expires: a date |
| the same, with a date instead | `{ expires: new Date(Date.now() + 30 * DAY) }` (use `maxAge` **or** `expires`, not both) | Expires: that date |
| "only the settings page receives it" | `{ maxAge: 365 * DAY, path: '/settings' }`: other pages don't get it in `req.cookies` | Path: `/settings` |
| "the user must not be able to change it" | `{ signed: true }`, read with `req.signedCookies.x` (`false` if edited). Needs `cookieParser(SECRET)` | the value starts with `s%3A` |
| "JavaScript in the page must not read it" | `{ httpOnly: true }` (put it on everything unless the page's JS needs the value) | the HttpOnly column is ✓ |
| "only over HTTPS" | `{ secure: true }`: **don't** use it on `http://localhost`, or the browser drops the cookie | the Secure column is ✓ |
| "not sent from other sites" | `{ sameSite: 'lax' }` (or `'strict'`) | SameSite: Lax |

**Switching one kind to another:** a cookie is replaced by setting it again with the **same name and path**.
- persistent → session: `res.cookie('theme', value, { httpOnly: true })` (the same call, without `maxAge`)
- session → persistent: the same call, **with** `maxAge`
- delete it now: `res.clearCookie('theme')`, or with its path: `res.clearCookie('tipDismissed', { path: '/settings' })`. **The path must match**, or the old one stays.

**The session's own cookie (`sid`)** is set up once, in `session({ ... cookie: { ... } })`:

```js
cookie: { httpOnly: true, sameSite: 'lax', maxAge: 30 * 60 * 1000 }   // persistent: the login survives closing the browser, for 30 min
cookie: { httpOnly: true, sameSite: 'lax' }                           // session cookie: logged out when the browser closes
rolling: true                                                         // (next to cookie:) restart the 30 min on every request
```

A "Remember me" checkbox at login (after `regenerate`): `if (req.body.remember) req.session.cookie.maxAge = 30 * DAY;` and leave it out otherwise, so it dies with the browser.

**Test it:** set the cookie, close **every** browser window, reopen, and check whether it's still in DevTools. A session cookie is gone; a persistent one is still there. (Chrome's "Continue where you left off" setting can keep session cookies alive, so check that setting if a test looks wrong.)
