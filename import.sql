SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";

DROP TABLE IF EXISTS `avis`;
CREATE TABLE `avis` (
id bigint UNSIGNED NOT NULL AUTO_INCREMENT,
user_id bigint UNSIGNED NOT NULL,
chambre_id bigint UNSIGNED NOT NULL,
note int NOT NULL,
commentaire text COLLATE utf8mb4_unicode_ci,
visible tinyint(1) NOT NULL DEFAULT '1',
created_at timestamp NULL DEFAULT NULL,
updated_at timestamp NULL DEFAULT NULL,
PRIMARY KEY (id),
KEY avis_user_id_foreign (user_id),
KEY avis_chambre_id_foreign (chambre_id)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `cache`;
CREATE TABLE `cache` (
key varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
value mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
expiration bigint NOT NULL,
PRIMARY KEY (key),
KEY cache_expiration_index (expiration)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `cache_locks`;
CREATE TABLE `cache_locks` (
key varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
owner varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
expiration bigint NOT NULL,
PRIMARY KEY (key),
KEY cache_locks_expiration_index (expiration)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `chambres`;
CREATE TABLE `chambres` (
id bigint UNSIGNED NOT NULL AUTO_INCREMENT,
hotel_id bigint UNSIGNED NOT NULL,
numero varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
type varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
prix decimal(10,2) NOT NULL,
capacite int NOT NULL,
statut enum('libre','occupée','maintenance') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'libre',
description text COLLATE utf8mb4_unicode_ci,
image varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
created_at timestamp NULL DEFAULT NULL,
updated_at timestamp NULL DEFAULT NULL,
PRIMARY KEY (id),
UNIQUE KEY chambres_numero_unique (numero),
KEY chambres_hotel_id_foreign (hotel_id)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `failed_jobs`;
CREATE TABLE `failed_jobs` (
id bigint UNSIGNED NOT NULL AUTO_INCREMENT,
uuid varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
connection text COLLATE utf8mb4_unicode_ci NOT NULL,
queue text COLLATE utf8mb4_unicode_ci NOT NULL,
payload longtext COLLATE utf8mb4_unicode_ci NOT NULL,
exception longtext COLLATE utf8mb4_unicode_ci NOT NULL,
failed_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
PRIMARY KEY (id),
UNIQUE KEY failed_jobs_uuid_unique (uuid)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `hotels`;
CREATE TABLE `hotels` (
id bigint UNSIGNED NOT NULL AUTO_INCREMENT,
nom varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
adresse text COLLATE utf8mb4_unicode_ci NOT NULL,
latitude decimal(10,7) NOT NULL,
longitude decimal(10,7) NOT NULL,
description text COLLATE utf8mb4_unicode_ci,
gerant_id bigint UNSIGNED NOT NULL,
created_at timestamp NULL DEFAULT NULL,
updated_at timestamp NULL DEFAULT NULL,
PRIMARY KEY (id),
KEY hotels_gerant_id_foreign (gerant_id)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `jobs`;
CREATE TABLE `jobs` (
id bigint UNSIGNED NOT NULL AUTO_INCREMENT,
queue varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
payload longtext COLLATE utf8mb4_unicode_ci NOT NULL,
attempts tinyint UNSIGNED NOT NULL,
reserved_at int UNSIGNED DEFAULT NULL,
available_at int UNSIGNED NOT NULL,
created_at int UNSIGNED NOT NULL,
PRIMARY KEY (id),
KEY jobs_queue_index (queue)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `job_batches`;
CREATE TABLE `job_batches` (
id varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
name varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
total_jobs int NOT NULL,
pending_jobs int NOT NULL,
failed_jobs int NOT NULL,
failed_job_ids longtext COLLATE utf8mb4_unicode_ci NOT NULL,
options mediumtext COLLATE utf8mb4_unicode_ci,
cancelled_at int DEFAULT NULL,
created_at int NOT NULL,
finished_at int DEFAULT NULL,
PRIMARY KEY (id)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `migrations`;
CREATE TABLE `migrations` (
id int UNSIGNED NOT NULL AUTO_INCREMENT,
migration varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
batch int NOT NULL,
PRIMARY KEY (id)
) ENGINE=MyISAM AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `migrations` (id, migration, batch) VALUES
(1, '0001_01_01_000000_create_users_table', 1),
(2, '0001_01_01_000001_create_cache_table', 1),
(3, '0001_01_01_000002_create_jobs_table', 1),
(4, '2024_11_20_000002_create_hotels_table', 1),
(5, '2024_11_20_000003_create_chambres_table', 1),
(6, '2024_11_20_000004_create_reservations_table', 1),
(7, '2024_11_20_000005_create_paiements_table', 1),
(8, '2024_11_20_000006_create_options_table', 1),
(9, '2024_11_20_000007_create_reservation_option_table', 1),
(10, '2024_11_20_000008_create_avis_table', 1),
(11, '2024_11_21_000001_add_role_to_users_table', 1),
(12, '2024_11_21_000002_create_custom_users_table', 1);

DROP TABLE IF EXISTS `options`;
CREATE TABLE `options` (
id bigint UNSIGNED NOT NULL AUTO_INCREMENT,
nom varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
prix decimal(10,2) NOT NULL,
created_at timestamp NULL DEFAULT NULL,
updated_at timestamp NULL DEFAULT NULL,
PRIMARY KEY (id)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `paiements`;
CREATE TABLE `paiements` (
id bigint UNSIGNED NOT NULL AUTO_INCREMENT,
reservation_id bigint UNSIGNED NOT NULL,
montant decimal(10,2) NOT NULL,
methode enum('cash','mobile_money','carte') COLLATE utf8mb4_unicode_ci NOT NULL,
statut enum('en_attente','paye','echeoue') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'en_attente',
created_at timestamp NULL DEFAULT NULL,
updated_at timestamp NULL DEFAULT NULL,
PRIMARY KEY (id),
KEY paiements_reservation_id_foreign (reservation_id)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `password_reset_tokens`;
CREATE TABLE `password_reset_tokens` (
email varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
token varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
created_at timestamp NULL DEFAULT NULL,
PRIMARY KEY (email)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `reservations`;
CREATE TABLE `reservations` (
id bigint UNSIGNED NOT NULL AUTO_INCREMENT,
user_id bigint UNSIGNED NOT NULL,
chambre_id bigint UNSIGNED NOT NULL,
date_arrivee date NOT NULL,
date_depart date NOT NULL,
statut enum('en_attente','confirmee','annulee') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'en_attente',
demande_speciale text COLLATE utf8mb4_unicode_ci,
created_at timestamp NULL DEFAULT NULL,
updated_at timestamp NULL DEFAULT NULL,
PRIMARY KEY (id),
KEY reservations_user_id_foreign (user_id),
KEY reservations_chambre_id_foreign (chambre_id)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `reservation_option`;
CREATE TABLE `reservation_option` (
reservation_id bigint UNSIGNED NOT NULL,
option_id bigint UNSIGNED NOT NULL,
quantite int NOT NULL DEFAULT '1',
created_at timestamp NULL DEFAULT NULL,
updated_at timestamp NULL DEFAULT NULL,
PRIMARY KEY (reservation_id,option_id),
KEY reservation_option_option_id_foreign (option_id)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `sessions`;
CREATE TABLE `sessions` (
id varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
user_id bigint UNSIGNED DEFAULT NULL,
ip_address varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
user_agent text COLLATE utf8mb4_unicode_ci,
payload longtext COLLATE utf8mb4_unicode_ci NOT NULL,
last_activity int NOT NULL,
PRIMARY KEY (id),
KEY sessions_user_id_index (user_id),
KEY sessions_last_activity_index (last_activity)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
id bigint UNSIGNED NOT NULL AUTO_INCREMENT,
nom varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
prenom varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
email varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
phone varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
password varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
role enum('admin','gerant','client') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'client',
email_verified_at timestamp NULL DEFAULT NULL,
remember_token varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
created_at timestamp NULL DEFAULT NULL,
updated_at timestamp NULL DEFAULT NULL,
PRIMARY KEY (id),
UNIQUE KEY users_email_unique (email)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

COMMIT;
