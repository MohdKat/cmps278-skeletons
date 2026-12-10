# Practice set, Exercise 4: answers

1. Cookie visits 3, session visits 3.
2. "Welcome, faysal_1!", cookie visits 4, session visits 1. `regenerate()` makes a brand-new, empty session, so the session counter starts again. The visits cookie in the browser is untouched.
3. After two more visits it's cookie 6, session 3. "Clear visit cookie" redirects to `/`, which shows cookie **1** (it started again from nothing) and session **4**.
4. Yes, he's still logged in. The session cookie has `maxAge: 30 min`, so it's a persistent cookie that survives closing the browser, and the server still has the session. To log out on close, remove `maxAge` so it becomes a browser-session cookie.
5. He sees "Welcome, Guest!" with session visits 1. The default MemoryStore lives in RAM, so every session was lost. The visits cookie survived because it lives in the browser. A store that survives restarts: `connect-mongo` (or connect-redis, or a SQL store).
6. Logout destroys the session and clears its cookie, then redirects to `/`. That GET writes `req.session.visits`, so a **new** session is created with a new `sessionId`.
7. The attacker is logged in as faysal_1: **session hijacking**. What reduces the risk: `httpOnly` (scripts can't steal it), `secure` (only sent over HTTPS), and a short `maxAge` or `sameSite`. A made-up id fails the signature check made with the secret and matches no stored session, so the server starts a fresh one: Guest.
8. To prevent **session fixation**. If an attacker planted a known session id before login, setting only `username` would log that same id in. `regenerate()` issues a new, unknown id when privilege changes.
9. `httpOnly` → (b). `secure` → (c). `sameSite: "lax"` → (a). Signing → (d).
10. (a) cookie, (b) session, (c) session, (d) session, (e) cookie. (f) On the server, ideally per account in the database: a cookie can be deleted, and even a session can be reset by dropping its cookie.
11. The four mistakes: cookie-parser is never `app.use`d, so `req.cookies` is undefined. `res.cookie` comes after `res.send`, so the headers are already sent and it throws. `maxAge` is in **ms**, so 7×24×60×60 is about 10 minutes, not 7 days (multiply by 1000). `clearCookie("tipDismissed")` without `{ path: "/settings" }` deletes nothing. Bonus: the theme from the query is never validated, and it's injected raw into the HTML (XSS).
12. demo.js sends it on the very first `GET /`, because that handler writes `req.session.visits`. In Ex 2 the products page alone creates none: it only reads the session, and the first write is "Add to cart".
13. Cookies belong to a **host**, not a port. `localhost:3000` and `localhost:3003` share them, so demo.js read Ex 1's `visits=5` and showed 6. It then overwrote that same cookie with 6 and a **1-day** maxAge, so Ex 1's counter is now 6 too, and it expires in a day instead of a year.
