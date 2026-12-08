-- Run once:   mysql -u student -p < schema.sql      (or paste it into phpMyAdmin's SQL tab)
-- CHANGE: the database name, the table name and the columns

CREATE DATABASE IF NOT EXISTS skeleton;
USE skeleton;

DROP TABLE IF EXISTS items;
CREATE TABLE items (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(60)   NOT NULL,
  category    VARCHAR(30)   NOT NULL,
  state       VARCHAR(10)   NOT NULL,
  price       DECIMAL(8,2)  NOT NULL,
  available   BOOLEAN       NOT NULL DEFAULT TRUE,     -- comes back as 1 or 0
  description VARCHAR(300)  NOT NULL DEFAULT '',
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO items (title, category, state, price, available, description) VALUES
  ('Web Programming book', 'Books', 'Used', 25.00, TRUE, 'Some notes in the margins.'),
  ('USB-C charger', 'Electronics', 'New', 15.00, FALSE, '');
