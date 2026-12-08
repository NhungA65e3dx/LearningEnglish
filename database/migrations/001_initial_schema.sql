-- MySQL 8.0+ Schema for Learning English (TOEIC Match & Grade 11)
-- Matches EF Core Migration: 20261208000001_InitialCreate

CREATE DATABASE IF NOT EXISTS `learning_english`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `learning_english`;

CREATE TABLE IF NOT EXISTS `toeic_topics` (
  `topic_key` VARCHAR(64) NOT NULL,
  `label` VARCHAR(150) NOT NULL,
  `icon` VARCHAR(16) NOT NULL,
  PRIMARY KEY (`topic_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `toeic_words` (
  `id` VARCHAR(64) NOT NULL,
  `en` VARCHAR(150) NOT NULL,
  `phonetic` VARCHAR(120) NOT NULL DEFAULT '',
  `pos` VARCHAR(32) NOT NULL DEFAULT '',
  `vi` VARCHAR(255) NOT NULL,
  `topic_key` VARCHAR(64) NOT NULL,
  `level` VARCHAR(16) NOT NULL DEFAULT '450+',
  `example` VARCHAR(500) NOT NULL DEFAULT '',
  `example_vi` VARCHAR(500) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_toeic_words_topic` (`topic_key`),
  KEY `idx_toeic_words_level` (`level`),
  CONSTRAINT `fk_toeic_words_topic` FOREIGN KEY (`topic_key`) REFERENCES `toeic_topics` (`topic_key`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `g11_units` (
  `unit_key` VARCHAR(64) NOT NULL,
  `label` VARCHAR(200) NOT NULL,
  `short_name` VARCHAR(64) NOT NULL,
  `vi_title` VARCHAR(200) NOT NULL,
  `icon` VARCHAR(16) NOT NULL,
  `grammar_label` VARCHAR(255) NOT NULL,
  `formula` VARCHAR(500) NOT NULL DEFAULT '',
  `tip` VARCHAR(1000) NOT NULL DEFAULT '',
  PRIMARY KEY (`unit_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `g11_vocab` (
  `id` VARCHAR(64) NOT NULL,
  `unit_key` VARCHAR(64) NOT NULL,
  `en` VARCHAR(150) NOT NULL,
  `phonetic` VARCHAR(120) NOT NULL DEFAULT '',
  `pos` VARCHAR(32) NOT NULL DEFAULT '',
  `vi` VARCHAR(255) NOT NULL,
  `level` VARCHAR(32) NOT NULL DEFAULT 'standard',
  `example` VARCHAR(500) NOT NULL DEFAULT '',
  `example_vi` VARCHAR(500) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_g11_vocab_unit` (`unit_key`),
  KEY `idx_g11_vocab_level` (`level`),
  CONSTRAINT `fk_g11_vocab_unit` FOREIGN KEY (`unit_key`) REFERENCES `g11_units` (`unit_key`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `g11_scramble_sentences` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `unit_key` VARCHAR(64) NOT NULL,
  `level` VARCHAR(32) NOT NULL DEFAULT 'standard',
  `vi` VARCHAR(500) NOT NULL,
  `words_json` JSON NOT NULL,
  `explain` VARCHAR(1000) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_g11_scramble_unit` (`unit_key`),
  CONSTRAINT `fk_g11_scramble_unit` FOREIGN KEY (`unit_key`) REFERENCES `g11_units` (`unit_key`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `g11_quiz_items` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `unit_key` VARCHAR(64) NOT NULL,
  `level` VARCHAR(32) NOT NULL DEFAULT 'standard',
  `sentence` VARCHAR(500) NOT NULL,
  `options_json` JSON NOT NULL,
  `answer` VARCHAR(200) NOT NULL,
  `explain` VARCHAR(1000) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_g11_quiz_unit` (`unit_key`),
  CONSTRAINT `fk_g11_quiz_unit` FOREIGN KEY (`unit_key`) REFERENCES `g11_units` (`unit_key`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `user_word_progress` (
  `word_id` VARCHAR(64) NOT NULL,
  `is_mastered` TINYINT(1) NOT NULL DEFAULT 0,
  `is_weak` TINYINT(1) NOT NULL DEFAULT 0,
  `updated_at_utc` DATETIME(6) NOT NULL,
  PRIMARY KEY (`word_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `user_profile_stats` (
  `profile_key` VARCHAR(64) NOT NULL,
  `best_toeic_score` INT NOT NULL DEFAULT 0,
  `grade11_score` INT NOT NULL DEFAULT 0,
  `updated_at_utc` DATETIME(6) NOT NULL,
  PRIMARY KEY (`profile_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `game_sessions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `game_mode` VARCHAR(32) NOT NULL,
  `score` INT NOT NULL,
  `accuracy_percent` INT NOT NULL,
  `max_combo` INT NOT NULL,
  `duration_seconds` INT NOT NULL,
  `completed_at_utc` DATETIME(6) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
