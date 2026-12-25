-- TripMate Database Schema for MySQL 8.0+
-- Database: tripmate_database

CREATE DATABASE IF NOT EXISTS `tripmate_database`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `tripmate_database`;

-- 1. Users (Students & Coordinators)
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(120) NOT NULL,
  `register_number` VARCHAR(60) NOT NULL,
  `department` VARCHAR(100) NULL,
  `class_year` VARCHAR(40) NULL,
  `phone` VARCHAR(25) NULL,
  `email` VARCHAR(150) NULL,
  `avatar_url` VARCHAR(500) NULL,
  `password_hash` VARCHAR(255) NULL,
  `role` ENUM('student', 'coordinator') NOT NULL DEFAULT 'student',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_users_register_number` (`register_number`),
  INDEX `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Trips
CREATE TABLE IF NOT EXISTS `trips` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `trip_name` VARCHAR(160) NOT NULL,
  `college_name` VARCHAR(180) NOT NULL,
  `department` VARCHAR(120) NOT NULL,
  `description` TEXT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `cover_image` VARCHAR(500) NULL,
  `joining_code` VARCHAR(30) NOT NULL UNIQUE,
  `status` ENUM('upcoming', 'ongoing', 'completed') NOT NULL DEFAULT 'upcoming',
  `hotel_name` VARCHAR(180) NULL,
  `hotel_address` VARCHAR(300) NULL,
  `created_by` INT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_trips_joining_code` (`joining_code`),
  INDEX `idx_trips_status` (`status`),
  CONSTRAINT `fk_trips_created_by` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Buses
CREATE TABLE IF NOT EXISTS `buses` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `trip_id` INT NOT NULL,
  `bus_name` VARCHAR(80) NOT NULL,
  `bus_number` VARCHAR(40) NULL,
  `driver_name` VARCHAR(120) NULL,
  `driver_phone` VARCHAR(25) NULL,
  `capacity` INT NULL,
  INDEX `idx_buses_trip_id` (`trip_id`),
  CONSTRAINT `fk_buses_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Trip Participants
CREATE TABLE IF NOT EXISTS `trip_participants` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `trip_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  `bus_id` INT NULL,
  `joined_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_trip_participant` (`trip_id`, `user_id`),
  INDEX `idx_tp_trip_id` (`trip_id`),
  INDEX `idx_tp_user_id` (`user_id`),
  CONSTRAINT `fk_tp_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_tp_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_tp_bus` FOREIGN KEY (`bus_id`) REFERENCES `buses`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Destinations
CREATE TABLE IF NOT EXISTS `destinations` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(160) NOT NULL,
  `city` VARCHAR(100) NOT NULL,
  `state` VARCHAR(100) NOT NULL,
  `country` VARCHAR(100) NOT NULL DEFAULT 'India',
  `category` VARCHAR(60) NOT NULL DEFAULT 'Tourist Spot',
  `latitude` DECIMAL(10, 7) NULL,
  `longitude` DECIMAL(10, 7) NULL,
  `short_description` TEXT NULL,
  `history` TEXT NULL,
  `established_year` VARCHAR(40) NULL,
  `historical_importance` TEXT NULL,
  `cultural_significance` TEXT NULL,
  `interesting_facts` TEXT NULL,
  `opening_hours` VARCHAR(200) NULL,
  `entry_fee` VARCHAR(120) NULL,
  `best_time_to_visit` VARCHAR(160) NULL,
  `visitor_rules` TEXT NULL,
  `shopping_areas` TEXT NULL,
  `local_transport` TEXT NULL,
  `tips` TEXT NULL,
  `main_image` VARCHAR(500) NULL,
  `gallery_images` TEXT NULL,
  INDEX `idx_dest_city` (`city`),
  INDEX `idx_dest_category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Trip Destinations (Mapping & order)
CREATE TABLE IF NOT EXISTS `trip_destinations` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `trip_id` INT NOT NULL,
  `destination_id` INT NOT NULL,
  `visit_order` INT NOT NULL DEFAULT 1,
  `day_number` INT NOT NULL DEFAULT 1,
  UNIQUE KEY `uq_trip_destination` (`trip_id`, `destination_id`),
  INDEX `idx_td_trip_id` (`trip_id`),
  INDEX `idx_td_dest_id` (`destination_id`),
  CONSTRAINT `fk_td_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_td_destination` FOREIGN KEY (`destination_id`) REFERENCES `destinations`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Destination Attractions
CREATE TABLE IF NOT EXISTS `destination_attractions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `destination_id` INT NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `description` TEXT NULL,
  `location` VARCHAR(200) NULL,
  `image_url` VARCHAR(500) NULL,
  `category` VARCHAR(60) NULL,
  INDEX `idx_da_dest_id` (`destination_id`),
  CONSTRAINT `fk_da_dest` FOREIGN KEY (`destination_id`) REFERENCES `destinations`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Food Spots
CREATE TABLE IF NOT EXISTS `food_spots` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `destination_id` INT NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `description` TEXT NULL,
  `address` VARCHAR(250) NULL,
  `specialty` VARCHAR(160) NULL,
  `price_range` VARCHAR(80) NULL,
  `spot_type` VARCHAR(60) NULL,
  `image_url` VARCHAR(500) NULL,
  INDEX `idx_fs_dest_id` (`destination_id`),
  CONSTRAINT `fk_fs_dest` FOREIGN KEY (`destination_id`) REFERENCES `destinations`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Itinerary Days
CREATE TABLE IF NOT EXISTS `itinerary_days` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `trip_id` INT NOT NULL,
  `day_number` INT NOT NULL,
  `date` DATE NOT NULL,
  `title` VARCHAR(160) NOT NULL,
  `starting_location` VARCHAR(160) NULL,
  `accommodation` VARCHAR(200) NULL,
  `travel_details` TEXT NULL,
  `notes` TEXT NULL,
  UNIQUE KEY `uq_trip_day` (`trip_id`, `day_number`),
  INDEX `idx_id_trip_id` (`trip_id`),
  CONSTRAINT `fk_id_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Activities
CREATE TABLE IF NOT EXISTS `activities` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `itinerary_day_id` INT NOT NULL,
  `title` VARCHAR(160) NOT NULL,
  `description` TEXT NULL,
  `start_time` VARCHAR(20) NOT NULL,
  `end_time` VARCHAR(20) NULL,
  `location` VARCHAR(200) NULL,
  `destination_id` INT NULL,
  `activity_type` VARCHAR(50) NOT NULL DEFAULT 'visit',
  `image_url` VARCHAR(500) NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_completed` TINYINT(1) NOT NULL DEFAULT 0,
  INDEX `idx_act_day_id` (`itinerary_day_id`),
  CONSTRAINT `fk_act_day` FOREIGN KEY (`itinerary_day_id`) REFERENCES `itinerary_days`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_act_dest` FOREIGN KEY (`destination_id`) REFERENCES `destinations`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Attendance (Unique per trip + destination + user)
CREATE TABLE IF NOT EXISTS `attendance` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `trip_id` INT NOT NULL,
  `destination_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  `status` ENUM('present', 'absent') NOT NULL DEFAULT 'present',
  `marked_by` INT NULL,
  `marked_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_attendance_trip_dest_user` (`trip_id`, `destination_id`, `user_id`),
  INDEX `idx_att_trip_dest` (`trip_id`, `destination_id`),
  INDEX `idx_att_user` (`user_id`),
  CONSTRAINT `fk_att_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_att_dest` FOREIGN KEY (`destination_id`) REFERENCES `destinations`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_att_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_att_marked_by` FOREIGN KEY (`marked_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Announcements
CREATE TABLE IF NOT EXISTS `announcements` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `trip_id` INT NOT NULL,
  `title` VARCHAR(180) NOT NULL,
  `message` TEXT NOT NULL,
  `priority` ENUM('normal', 'important', 'urgent') NOT NULL DEFAULT 'normal',
  `category` VARCHAR(60) NOT NULL DEFAULT 'General',
  `image_url` VARCHAR(500) NULL,
  `created_by` INT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_ann_trip_id` (`trip_id`),
  CONSTRAINT `fk_ann_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ann_user` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Memories (Photo Gallery)
CREATE TABLE IF NOT EXISTS `memories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `trip_id` INT NOT NULL,
  `destination_id` INT NULL,
  `day_number` INT NULL,
  `user_id` INT NOT NULL,
  `image_url` VARCHAR(500) NOT NULL,
  `caption` VARCHAR(400) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_mem_trip_id` (`trip_id`),
  CONSTRAINT `fk_mem_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mem_dest` FOREIGN KEY (`destination_id`) REFERENCES `destinations`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_mem_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Emergency Contacts
CREATE TABLE IF NOT EXISTS `emergency_contacts` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `trip_id` INT NOT NULL,
  `name` VARCHAR(140) NOT NULL,
  `phone` VARCHAR(30) NOT NULL,
  `contact_type` VARCHAR(60) NOT NULL DEFAULT 'Coordinator',
  `notes` VARCHAR(300) NULL,
  INDEX `idx_ec_trip_id` (`trip_id`),
  CONSTRAINT `fk_ec_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Favourites
CREATE TABLE IF NOT EXISTS `favourites` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NOT NULL,
  `destination_id` INT NOT NULL,
  `personal_note` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_fav_user_dest` (`user_id`, `destination_id`),
  CONSTRAINT `fk_fav_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_fav_dest` FOREIGN KEY (`destination_id`) REFERENCES `destinations`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. Expenses
CREATE TABLE IF NOT EXISTS `expenses` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `trip_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  `description` VARCHAR(200) NOT NULL,
  `category` VARCHAR(60) NOT NULL DEFAULT 'Food',
  `amount` DECIMAL(10, 2) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_exp_trip_id` (`trip_id`),
  CONSTRAINT `fk_exp_trip` FOREIGN KEY (`trip_id`) REFERENCES `trips`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_exp_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
