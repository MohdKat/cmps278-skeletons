# 03 – CRUD with MySQL

The same app as `01`, on a MySQL table. Views use `item.id` (not `_id`) and `item.created_at`.

## Setup in WSL, once (MariaDB is MySQL-compatible and comes with Ubuntu)

```bash
sudo apt update && sudo apt install -y mariadb-server
sudo service mariadb start
sudo mariadb -e "CREATE USER IF NOT EXISTS 'student'@'localhost' IDENTIFIED BY 'student'; GRANT ALL ON *.* TO 'student'@'localhost'; FLUSH PRIVILEGES;"
mysql -u student -pstudent < schema.sql
```

After a reboot, run `sudo service mariadb start` again.

**With XAMPP on Windows instead:** start MySQL in XAMPP, run `schema.sql` in phpMyAdmin's SQL tab, and run Node **from Windows** (PowerShell), not WSL. From WSL, `localhost` doesn't reach XAMPP.

## Run

```bash
npm install
DB_USER=student DB_PASS=student node app.js
```

## Mongo → MySQL, side by side

| Mongo (01) | MySQL (03) |
| --- | --- |
| `Item.find(filter).sort({ createdAt: -1 })` | `SELECT * FROM items WHERE ... ORDER BY created_at DESC` |
| `{ title: { $regex: q, $options: 'i' } }` | `title LIKE ?` with `'%' + q + '%'` |
| `Item.findById(id)` → the document, or `null` | `SELECT ... WHERE id = ?` → `rows[0]`, or `rows.length === 0` |
| `Item.create({...})` → `item._id` | `INSERT ... VALUES (?, ?)` → `result.insertId` |
| `Object.assign(item, ...); await item.save()` | `UPDATE items SET a = ?, b = ? WHERE id = ?` |
| `Item.findByIdAndDelete(id)` | `DELETE FROM items WHERE id = ?` |
| id check `/^[0-9a-f]{24}$/i` | id check `/^\d+$/` |

**Rules:**
- **Always use `?` placeholders**, in the same order as the values array. Never build SQL with `+ req.body...`, because that's SQL injection.
- `const [rows] = await db.query(...)`: the brackets take the first element, the rows.
- `BOOLEAN` comes back as `1`/`0` (it still works in `if`). `BIGINT` can come back as a string, so wrap it in `Number(...)`.
- `DATETIME` has no time zone. If times look 2 hours off, store milliseconds in a `BIGINT` instead (`Date.now()`).
- Use the `mysql2` package, not `mysql`. The old one fails on MySQL 8 with `ER_NOT_SUPPORTED_AUTH_MODE`.
