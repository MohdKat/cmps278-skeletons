-- Run once:   mysql -u student -p < schema.sql      (or paste it into phpMyAdmin's SQL tab)
-- CHANGE: the database name, the table name and the columns

CREATE DATABASE IF NOT EXISTS petsim;
USE petsim;

CREATE TABLE IF NOT EXISTS pets (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(40) NOT NULL,       -- 1 to 40 characters (the server checks the minimum)
  species    VARCHAR(10) NOT NULL,       -- cat, dog, rabbit or fox (the server checks)
  hunger     INT NOT NULL DEFAULT 20,    -- the starting values from the spec
  energy     INT NOT NULL DEFAULT 80,
  happiness  INT NOT NULL DEFAULT 70,
  updated_at BIGINT NOT NULL             -- Date.now() in MILLISECONDS: no time-zone trouble
);

CREATE TABLE IF NOT EXISTS activities (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  pet_id     INT NOT NULL,               -- which pet this belongs to
  action     VARCHAR(20) NOT NULL,       -- Adopted, Fed, Played, Rested
  created_at BIGINT NOT NULL,
  FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE   -- release a pet: its history goes too
);