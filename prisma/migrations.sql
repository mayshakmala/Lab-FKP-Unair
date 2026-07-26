CREATE DATABASE IF NOT EXISTS fpk_lab;
USE fpk_lab;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nim VARCHAR(20) UNIQUE,
  nip VARCHAR(20) UNIQUE,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('MAHASISWA', 'EKSTERNAL', 'LABORAN', 'KASUBAG_SARPRAS', 'WAKIL_DEKAN') DEFAULT 'MAHASISWA',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS equipment (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  category VARCHAR(50),
  stock INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  capacity INT NOT NULL,
  location VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  type ENUM('ALAT', 'RUANG', 'PENELITIAN') NOT NULL,
  equipment_id INT,
  room_id INT,
  start_date DATETIME NOT NULL,
  end_date DATETIME NOT NULL,
  purpose TEXT,
  status ENUM('PENDING', 'APPROVED', 'REJECTED', 'RETURNED') DEFAULT 'PENDING',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (equipment_id) REFERENCES equipment(id),
  FOREIGN KEY (room_id) REFERENCES rooms(id)
);

CREATE TABLE IF NOT EXISTS return_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  returned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  condition TEXT,
  notes TEXT,
  FOREIGN KEY (booking_id) REFERENCES bookings(id)
);

CREATE TABLE IF NOT EXISTS clearance_letters (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  status ENUM('PENDING', 'APPROVED', 'REJECTED') DEFAULT 'PENDING',
  issued_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS check_ins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  room_id INT,
  research_title VARCHAR(255),
  check_in_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  duration_hours INT,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (room_id) REFERENCES rooms(id)
);

-- Seed data
INSERT INTO users (nim, name, password, role) VALUES
('142110001', 'Ahmad Fauzi', SHA2('142110001', 256), 'MAHASISWA'),
('142110002', 'Siti Nurhaliza', SHA2('142110002', 256), 'MAHASISWA'),
('142110003', 'Budi Santoso', SHA2('142110003', 256), 'MAHASISWA'),
(NULL, 'Dr. Lab Laboran', SHA2('laboran123', 256), 'LABORAN');

INSERT INTO equipment (name, description, category, stock) VALUES
('Mikroskop Binokuler', 'Mikroskop binokuler dengan perbesaran 1000x', 'Optik', 12),
('Spektrofotometer', 'Spektrofotometer UV-Vis', 'Analitik', 4),
('pH Meter Digital', 'pH meter digital portabel', 'Pengukuran', 8),
('Timbangan Analitik', 'Timbangan analitik presisi tinggi', 'Analitik', 6),
('Autoclave', 'Autoclave sterilisasi vertikal', 'Sterilisasi', 3),
('Centrifuge', 'Centrifuge laboratorium', 'Analitik', 5),
('Water Bath', 'Water bath digital', 'Laboratorium', 4),
('Oven', 'Oven laboratorium', 'Laboratorium', 3);

INSERT INTO rooms (name, capacity, location) VALUES
('Lab Biologi Dasar', 30, 'Gedung A Lt. 2'),
('Lab Kimia', 25, 'Gedung A Lt. 2'),
('Lab Komputer', 20, 'Gedung A Lt. 3'),
('Lab Mikrobiologi', 20, 'Gedung A Lt. 2'),
('Ruang Seminar', 50, 'Gedung A Lt. 1');
