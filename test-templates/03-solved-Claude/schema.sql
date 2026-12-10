-- Run once:   mysql -u student -pstudent < schema.sql
CREATE DATABASE IF NOT EXISTS petsim;
USE petsim;

CREATE TABLE IF NOT EXISTS pets (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(40) NOT NULL,
  species    VARCHAR(10) NOT NULL,       -- cat, dog, rabbit or fox (the server checks)
  hunger     INT NOT NULL DEFAULT 20,
  energy     INT NOT NULL DEFAULT 80,
  happiness  INT NOT NULL DEFAULT 70,
  updated_at BIGINT NOT NULL             -- Date.now() in milliseconds
);

CREATE TABLE IF NOT EXISTS activities (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  pet_id     INT NOT NULL,
  action     VARCHAR(20) NOT NULL,       -- Adopted, Fed, Played, Rested
  created_at BIGINT NOT NULL,
  FOREIGN KEY (pet_id) REFERENCES pets(id) ON DELETE CASCADE
);
