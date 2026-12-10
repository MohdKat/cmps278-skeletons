-- Padel court reservations (CMPS 278 final, Spring 2024/2025)
-- Run once:              mysql -u student -pstudent < schema.sql
-- Export for submission: mysqldump -u student -pstudent --databases padel > padel.sql

DROP DATABASE IF EXISTS padel;
CREATE DATABASE padel;
USE padel;

-- "Play Area: ID (int), Exact location (String)" + the coordinates the map needs
CREATE TABLE play_areas (
  id       INT PRIMARY KEY,
  location VARCHAR(100) NOT NULL,
  lat      DOUBLE NOT NULL,
  lng      DOUBLE NOT NULL
);

-- "Area Courts: AreaID (int), CourtID (int)"
CREATE TABLE area_courts (
  court_id INT PRIMARY KEY,
  area_id  INT NOT NULL,
  FOREIGN KEY (area_id) REFERENCES play_areas(id)
);

-- "Time Slots": the schedule is the same for every court, so app.js GENERATES the
-- 30-minute slots from it. Only the slots someone reserved are stored (reservation_details).

-- "Reservation Main: ReservationID (int), Client Name (String), Reservation Date"
CREATE TABLE reservations (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  client_name      VARCHAR(60)  NOT NULL,
  reservation_date DATE         NOT NULL,
  persons          INT          NOT NULL,
  total            DECIMAL(8,2) NOT NULL,
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- "Reservation Details: ReservationID, CourtID, TimeSlot": one row per court + slot
CREATE TABLE reservation_details (
  reservation_id INT     NOT NULL,
  court_id       INT     NOT NULL,
  slot           CHAR(5) NOT NULL,              -- "16:30"
  PRIMARY KEY (reservation_id, court_id, slot),
  FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE,
  FOREIGN KEY (court_id) REFERENCES area_courts(court_id)
);

INSERT INTO play_areas VALUES
  (1, 'Beirut - Hamra',     33.8959, 35.4784),
  (2, 'Jounieh - Kaslik',   33.9800, 35.6178),
  (3, 'Byblos - Old Port',  34.1210, 35.6440),
  (4, 'Tripoli - El Mina',  34.4500, 35.8160);

-- "you may assume that each location has only a single court"
INSERT INTO area_courts (court_id, area_id) VALUES (1, 1), (2, 2), (3, 3), (4, 4);
