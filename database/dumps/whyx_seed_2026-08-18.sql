-- MySQL dump 10.13  Distrib 8.0.42, for macos15.2 (arm64)
--
-- Host: 127.0.0.1    Database: whyx
-- ------------------------------------------------------
-- Server version	8.0.42

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `whyx`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `whyx` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `whyx`;

--
-- Table structure for table `_prisma_migrations`
--

DROP TABLE IF EXISTS `_prisma_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `_prisma_migrations` (
  `id` varchar(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `checksum` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `finished_at` datetime(3) DEFAULT NULL,
  `migration_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `logs` text COLLATE utf8mb4_unicode_ci,
  `rolled_back_at` datetime(3) DEFAULT NULL,
  `started_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `applied_steps_count` int unsigned NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `_prisma_migrations`
--

LOCK TABLES `_prisma_migrations` WRITE;
/*!40000 ALTER TABLE `_prisma_migrations` DISABLE KEYS */;
INSERT INTO `_prisma_migrations` VALUES ('26400c8b-8e35-4357-a28f-b781c5251c01','f3a2b102249bc6260f1954c951317ebafad6ec12393472179403b2cb03a00f2a','2026-08-18 06:17:30.810','20260813230000_add_notification_attempts',NULL,NULL,'2026-08-18 06:17:30.801',1),('852a4f56-1f7d-4b50-96f9-35b2c152c798','1ca9f6776708048211f940fb266e62034d6a696741ab3389adbbde9ec87f478c','2026-08-18 06:17:30.801','20260813173000_add_media_assets',NULL,NULL,'2026-08-18 06:17:30.797',1),('b683ae27-068c-49dd-9d82-88b1e3f7a593','5a041f7d4ac73228dee143285afa936a52b1e5f9af888fb34a0d99bea870a8d8','2026-08-18 06:17:30.778','20260813150000_initial',NULL,NULL,'2026-08-18 06:17:30.231',1),('c6095a30-1f48-4851-836a-d3e3d5a13019','e495c2dc028146e827d730106645e5e8ba508c9a2cae669d6f40c68b08fc6365','2026-08-18 06:17:30.797','20260813170000_add_reviews',NULL,NULL,'2026-08-18 06:17:30.778',1);
/*!40000 ALTER TABLE `_prisma_migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `additional_work_approvals`
--

DROP TABLE IF EXISTS `additional_work_approvals`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `additional_work_approvals` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `additional_work_request_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `approved` tinyint(1) NOT NULL,
  `actor_type` enum('CUSTOMER','SYSTEM_USER') COLLATE utf8mb4_unicode_ci NOT NULL,
  `actor_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reason` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `additional_work_approvals_additional_work_request_id_created_idx` (`additional_work_request_id`,`created_at`),
  CONSTRAINT `additional_work_approvals_additional_work_request_id_fkey` FOREIGN KEY (`additional_work_request_id`) REFERENCES `additional_work_requests` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `additional_work_approvals`
--

LOCK TABLES `additional_work_approvals` WRITE;
/*!40000 ALTER TABLE `additional_work_approvals` DISABLE KEYS */;
/*!40000 ALTER TABLE `additional_work_approvals` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `additional_work_items`
--

DROP TABLE IF EXISTS `additional_work_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `additional_work_items` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `additional_work_request_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quantity` int NOT NULL DEFAULT '1',
  `unit_price_paise` int NOT NULL,
  `tax_rate_bps` int NOT NULL,
  `line_total_paise` int NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `additional_work_items_additional_work_request_id_idx` (`additional_work_request_id`),
  CONSTRAINT `additional_work_items_additional_work_request_id_fkey` FOREIGN KEY (`additional_work_request_id`) REFERENCES `additional_work_requests` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `additional_work_items`
--

LOCK TABLES `additional_work_items` WRITE;
/*!40000 ALTER TABLE `additional_work_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `additional_work_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `additional_work_requests`
--

DROP TABLE IF EXISTS `additional_work_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `additional_work_requests` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_request_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `proposed_by_user_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('PROPOSED','APPROVED','REJECTED','CANCELLED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PROPOSED',
  `subtotal_paise` int NOT NULL,
  `tax_paise` int NOT NULL,
  `total_paise` int NOT NULL,
  `photos` json DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `additional_work_requests_service_request_id_status_idx` (`service_request_id`,`status`),
  CONSTRAINT `additional_work_requests_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `additional_work_requests`
--

LOCK TABLES `additional_work_requests` WRITE;
/*!40000 ALTER TABLE `additional_work_requests` DISABLE KEYS */;
/*!40000 ALTER TABLE `additional_work_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `audit_logs`
--

DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_logs` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `action` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_type` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_id` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `previous_value` json DEFAULT NULL,
  `new_value` json DEFAULT NULL,
  `ip_address` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `audit_logs_entity_type_entity_id_created_at_idx` (`entity_type`,`entity_id`,`created_at`),
  KEY `audit_logs_user_id_created_at_idx` (`user_id`,`created_at`),
  CONSTRAINT `audit_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `system_users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_logs`
--

LOCK TABLES `audit_logs` WRITE;
/*!40000 ALTER TABLE `audit_logs` DISABLE KEYS */;
INSERT INTO `audit_logs` VALUES ('cmsy9tdxf00ai2qz1wsyfrhod','cmsy9tduc000w2qz192gehf9q','SEED_OPERATIONAL_DATA_READY','System','whyx-seed-v1',NULL,'{\"bookings\": 6, \"quoteReference\": \"WHYX-QR-SEED-001\"}','127.0.0.1','WhyX idempotent database seed','2026-08-18 06:17:33.124');
/*!40000 ALTER TABLE `audit_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cart_item_addons`
--

DROP TABLE IF EXISTS `cart_item_addons`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cart_item_addons` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `cart_item_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `addon_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quantity` int NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `cart_item_addons_cart_item_id_addon_id_key` (`cart_item_id`,`addon_id`),
  KEY `cart_item_addons_addon_id_idx` (`addon_id`),
  CONSTRAINT `cart_item_addons_addon_id_fkey` FOREIGN KEY (`addon_id`) REFERENCES `service_addons` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `cart_item_addons_cart_item_id_fkey` FOREIGN KEY (`cart_item_id`) REFERENCES `cart_items` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cart_item_addons`
--

LOCK TABLES `cart_item_addons` WRITE;
/*!40000 ALTER TABLE `cart_item_addons` DISABLE KEYS */;
/*!40000 ALTER TABLE `cart_item_addons` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cart_items`
--

DROP TABLE IF EXISTS `cart_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cart_items` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `cart_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `variant_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `quantity` int NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `cart_items_cart_id_idx` (`cart_id`),
  KEY `cart_items_service_id_idx` (`service_id`),
  KEY `cart_items_variant_id_fkey` (`variant_id`),
  CONSTRAINT `cart_items_cart_id_fkey` FOREIGN KEY (`cart_id`) REFERENCES `carts` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `cart_items_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `cart_items_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `service_variants` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cart_items`
--

LOCK TABLES `cart_items` WRITE;
/*!40000 ALTER TABLE `cart_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `cart_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `carts`
--

DROP TABLE IF EXISTS `carts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `carts` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `token` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `pincode_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','CHECKED_OUT','ABANDONED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `coupon_code` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `discount_paise` int NOT NULL DEFAULT '0',
  `expires_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `carts_token_key` (`token`),
  KEY `carts_customer_id_status_idx` (`customer_id`,`status`),
  KEY `carts_pincode_id_status_idx` (`pincode_id`,`status`),
  CONSTRAINT `carts_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `carts_pincode_id_fkey` FOREIGN KEY (`pincode_id`) REFERENCES `pincodes` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `carts`
--

LOCK TABLES `carts` WRITE;
/*!40000 ALTER TABLE `carts` DISABLE KEYS */;
/*!40000 ALTER TABLE `carts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `categories`
--

DROP TABLE IF EXISTS `categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `categories` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(140) COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `short_description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `detailed_description` text COLLATE utf8mb4_unicode_ci,
  `icon_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `thumbnail_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `banner_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `seo_title` varchar(160) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `seo_description` varchar(320) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sort_order` int NOT NULL DEFAULT '0',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `featured` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  `deleted_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `categories_slug_key` (`slug`),
  UNIQUE KEY `categories_code_key` (`code`),
  KEY `categories_active_sort_order_idx` (`active`,`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `categories`
--

LOCK TABLES `categories` WRITE;
/*!40000 ALTER TABLE `categories` DISABLE KEYS */;
INSERT INTO `categories` VALUES ('cmsy9tduw00202qz1jqvlga17','Home Cleaning','home-cleaning','CLEANING','Detailed, careful cleaning services for Mysuru homes.',NULL,NULL,NULL,NULL,NULL,NULL,0,1,1,'2026-08-18 06:17:33.033','2026-08-18 06:17:33.033',NULL),('cmsy9tduy002f2qz1u7ta0vey','Electrical Services','electrical','ELECTRICAL','Qualified help for common household electrical work.',NULL,NULL,NULL,NULL,NULL,NULL,0,1,1,'2026-08-18 06:17:33.035','2026-08-18 06:17:33.035',NULL),('cmsy9tdv0002u2qz1nedyer72','Plumbing','plumbing','PLUMBING','Reliable diagnosis and repair for household plumbing.',NULL,NULL,NULL,NULL,NULL,NULL,0,1,1,'2026-08-18 06:17:33.036','2026-08-18 06:17:33.036',NULL),('cmsy9tdv100392qz12eoxn0ox','Home Appliance Repairs','appliance-repair','APPLIANCE','Service and repair for essential home appliances.',NULL,NULL,NULL,NULL,NULL,NULL,0,1,1,'2026-08-18 06:17:33.037','2026-08-18 06:17:33.037',NULL),('cmsy9tdv2003o2qz1xgy6c1my','Furniture Repairs','furniture-repair','FURNITURE','Assessment-led repair for furniture and custom carpentry.',NULL,NULL,NULL,NULL,NULL,NULL,0,1,1,'2026-08-18 06:17:33.038','2026-08-18 06:17:33.038',NULL);
/*!40000 ALTER TABLE `categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `category_serviceability`
--

DROP TABLE IF EXISTS `category_serviceability`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `category_serviceability` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `pincode_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `category_serviceability_category_id_pincode_id_key` (`category_id`,`pincode_id`),
  KEY `category_serviceability_pincode_id_active_idx` (`pincode_id`,`active`),
  CONSTRAINT `category_serviceability_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `category_serviceability_pincode_id_fkey` FOREIGN KEY (`pincode_id`) REFERENCES `pincodes` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `category_serviceability`
--

LOCK TABLES `category_serviceability` WRITE;
/*!40000 ALTER TABLE `category_serviceability` DISABLE KEYS */;
INSERT INTO `category_serviceability` VALUES ('cmsy9tduy00212qz1xoiop5qw','cmsy9tduw00202qz1jqvlga17','cmsy9tdul00152qz1nvfnvtqs',1,'2026-08-18 06:17:33.034','2026-08-18 06:17:33.034'),('cmsy9tduy00222qz1zhz552s4','cmsy9tduw00202qz1jqvlga17','cmsy9tdum00172qz1jaei28wd',1,'2026-08-18 06:17:33.034','2026-08-18 06:17:33.034'),('cmsy9tduy00232qz1lcwwmrr0','cmsy9tduw00202qz1jqvlga17','cmsy9tdun00192qz1i3ny9igv',1,'2026-08-18 06:17:33.034','2026-08-18 06:17:33.034'),('cmsy9tduy00242qz1v1c0k8km','cmsy9tduw00202qz1jqvlga17','cmsy9tduo001b2qz1ptmolp1i',1,'2026-08-18 06:17:33.034','2026-08-18 06:17:33.034'),('cmsy9tduy00252qz1hh4yc6x9','cmsy9tduw00202qz1jqvlga17','cmsy9tduo001d2qz1kb51evht',1,'2026-08-18 06:17:33.034','2026-08-18 06:17:33.034'),('cmsy9tduy00262qz1zz3am3po','cmsy9tduw00202qz1jqvlga17','cmsy9tdup001f2qz1dwalapza',1,'2026-08-18 06:17:33.034','2026-08-18 06:17:33.034'),('cmsy9tduy00272qz1xlznvnrw','cmsy9tduw00202qz1jqvlga17','cmsy9tdup001h2qz1vvffy621',1,'2026-08-18 06:17:33.034','2026-08-18 06:17:33.034'),('cmsy9tduy00282qz1olbmt7ek','cmsy9tduw00202qz1jqvlga17','cmsy9tduq001j2qz10oyvw4n2',1,'2026-08-18 06:17:33.034','2026-08-18 06:17:33.034'),('cmsy9tduy00292qz1n76vk3m1','cmsy9tduw00202qz1jqvlga17','cmsy9tduq001l2qz1ze9t6mz1',1,'2026-08-18 06:17:33.034','2026-08-18 06:17:33.034'),('cmsy9tduy002a2qz14rzks6r9','cmsy9tduw00202qz1jqvlga17','cmsy9tduq001n2qz1ojv43f87',1,'2026-08-18 06:17:33.034','2026-08-18 06:17:33.034'),('cmsy9tduy002b2qz1je4v65y8','cmsy9tduw00202qz1jqvlga17','cmsy9tdur001p2qz15lsio0x4',1,'2026-08-18 06:17:33.034','2026-08-18 06:17:33.034'),('cmsy9tduy002c2qz1wlevn277','cmsy9tduw00202qz1jqvlga17','cmsy9tdus001r2qz1ajftn0vm',1,'2026-08-18 06:17:33.034','2026-08-18 06:17:33.034'),('cmsy9tduy002d2qz1t5vujto2','cmsy9tduw00202qz1jqvlga17','cmsy9tdus001t2qz169569kol',1,'2026-08-18 06:17:33.034','2026-08-18 06:17:33.034'),('cmsy9tduy002e2qz16rch9nu7','cmsy9tduw00202qz1jqvlga17','cmsy9tduu001v2qz1b0pqodk3',1,'2026-08-18 06:17:33.034','2026-08-18 06:17:33.034'),('cmsy9tduz002g2qz176v16zra','cmsy9tduy002f2qz1u7ta0vey','cmsy9tdul00152qz1nvfnvtqs',1,'2026-08-18 06:17:33.035','2026-08-18 06:17:33.035'),('cmsy9tduz002h2qz14co73ezs','cmsy9tduy002f2qz1u7ta0vey','cmsy9tdum00172qz1jaei28wd',1,'2026-08-18 06:17:33.035','2026-08-18 06:17:33.035'),('cmsy9tduz002i2qz1hcn9a2k6','cmsy9tduy002f2qz1u7ta0vey','cmsy9tdun00192qz1i3ny9igv',1,'2026-08-18 06:17:33.035','2026-08-18 06:17:33.035'),('cmsy9tduz002j2qz1prcrne6c','cmsy9tduy002f2qz1u7ta0vey','cmsy9tduo001b2qz1ptmolp1i',1,'2026-08-18 06:17:33.035','2026-08-18 06:17:33.035'),('cmsy9tduz002k2qz174a92x5i','cmsy9tduy002f2qz1u7ta0vey','cmsy9tduo001d2qz1kb51evht',1,'2026-08-18 06:17:33.035','2026-08-18 06:17:33.035'),('cmsy9tduz002l2qz1ugetygm6','cmsy9tduy002f2qz1u7ta0vey','cmsy9tdup001f2qz1dwalapza',1,'2026-08-18 06:17:33.035','2026-08-18 06:17:33.035'),('cmsy9tduz002m2qz15l90mg0k','cmsy9tduy002f2qz1u7ta0vey','cmsy9tdup001h2qz1vvffy621',1,'2026-08-18 06:17:33.035','2026-08-18 06:17:33.035'),('cmsy9tduz002n2qz1ybv3fisk','cmsy9tduy002f2qz1u7ta0vey','cmsy9tduq001j2qz10oyvw4n2',1,'2026-08-18 06:17:33.035','2026-08-18 06:17:33.035'),('cmsy9tduz002o2qz1ywsd6uu8','cmsy9tduy002f2qz1u7ta0vey','cmsy9tduq001l2qz1ze9t6mz1',1,'2026-08-18 06:17:33.035','2026-08-18 06:17:33.035'),('cmsy9tduz002p2qz17wzlrwfo','cmsy9tduy002f2qz1u7ta0vey','cmsy9tduq001n2qz1ojv43f87',1,'2026-08-18 06:17:33.035','2026-08-18 06:17:33.035'),('cmsy9tduz002q2qz1ynxmftrq','cmsy9tduy002f2qz1u7ta0vey','cmsy9tdur001p2qz15lsio0x4',1,'2026-08-18 06:17:33.035','2026-08-18 06:17:33.035'),('cmsy9tduz002r2qz1pxgii8gq','cmsy9tduy002f2qz1u7ta0vey','cmsy9tdus001r2qz1ajftn0vm',1,'2026-08-18 06:17:33.035','2026-08-18 06:17:33.035'),('cmsy9tduz002s2qz1ql0trurw','cmsy9tduy002f2qz1u7ta0vey','cmsy9tdus001t2qz169569kol',1,'2026-08-18 06:17:33.035','2026-08-18 06:17:33.035'),('cmsy9tduz002t2qz1cj5hgnkt','cmsy9tduy002f2qz1u7ta0vey','cmsy9tduu001v2qz1b0pqodk3',1,'2026-08-18 06:17:33.035','2026-08-18 06:17:33.035'),('cmsy9tdv0002v2qz1gksm4fr3','cmsy9tdv0002u2qz1nedyer72','cmsy9tdul00152qz1nvfnvtqs',1,'2026-08-18 06:17:33.037','2026-08-18 06:17:33.037'),('cmsy9tdv0002w2qz1hos6cogr','cmsy9tdv0002u2qz1nedyer72','cmsy9tdum00172qz1jaei28wd',1,'2026-08-18 06:17:33.037','2026-08-18 06:17:33.037'),('cmsy9tdv0002x2qz1tnxdwn9y','cmsy9tdv0002u2qz1nedyer72','cmsy9tdun00192qz1i3ny9igv',1,'2026-08-18 06:17:33.037','2026-08-18 06:17:33.037'),('cmsy9tdv0002y2qz1akdxl361','cmsy9tdv0002u2qz1nedyer72','cmsy9tduo001b2qz1ptmolp1i',1,'2026-08-18 06:17:33.037','2026-08-18 06:17:33.037'),('cmsy9tdv0002z2qz13nornono','cmsy9tdv0002u2qz1nedyer72','cmsy9tduo001d2qz1kb51evht',1,'2026-08-18 06:17:33.037','2026-08-18 06:17:33.037'),('cmsy9tdv000302qz10ni5oogm','cmsy9tdv0002u2qz1nedyer72','cmsy9tdup001f2qz1dwalapza',1,'2026-08-18 06:17:33.037','2026-08-18 06:17:33.037'),('cmsy9tdv000312qz1hrjpytxt','cmsy9tdv0002u2qz1nedyer72','cmsy9tdup001h2qz1vvffy621',1,'2026-08-18 06:17:33.037','2026-08-18 06:17:33.037'),('cmsy9tdv000322qz15tdtd6dn','cmsy9tdv0002u2qz1nedyer72','cmsy9tduq001j2qz10oyvw4n2',1,'2026-08-18 06:17:33.037','2026-08-18 06:17:33.037'),('cmsy9tdv000332qz1y08r3108','cmsy9tdv0002u2qz1nedyer72','cmsy9tduq001l2qz1ze9t6mz1',1,'2026-08-18 06:17:33.037','2026-08-18 06:17:33.037'),('cmsy9tdv000342qz194sw2h23','cmsy9tdv0002u2qz1nedyer72','cmsy9tduq001n2qz1ojv43f87',1,'2026-08-18 06:17:33.037','2026-08-18 06:17:33.037'),('cmsy9tdv000352qz12640anei','cmsy9tdv0002u2qz1nedyer72','cmsy9tdur001p2qz15lsio0x4',1,'2026-08-18 06:17:33.037','2026-08-18 06:17:33.037'),('cmsy9tdv000362qz12b4nx5nh','cmsy9tdv0002u2qz1nedyer72','cmsy9tdus001r2qz1ajftn0vm',1,'2026-08-18 06:17:33.037','2026-08-18 06:17:33.037'),('cmsy9tdv000372qz1vjh7zca5','cmsy9tdv0002u2qz1nedyer72','cmsy9tdus001t2qz169569kol',1,'2026-08-18 06:17:33.037','2026-08-18 06:17:33.037'),('cmsy9tdv000382qz1a6sqjgnn','cmsy9tdv0002u2qz1nedyer72','cmsy9tduu001v2qz1b0pqodk3',1,'2026-08-18 06:17:33.037','2026-08-18 06:17:33.037'),('cmsy9tdv1003a2qz148nh56kg','cmsy9tdv100392qz12eoxn0ox','cmsy9tdul00152qz1nvfnvtqs',1,'2026-08-18 06:17:33.038','2026-08-18 06:17:33.038'),('cmsy9tdv1003b2qz17qd15q4t','cmsy9tdv100392qz12eoxn0ox','cmsy9tdum00172qz1jaei28wd',1,'2026-08-18 06:17:33.038','2026-08-18 06:17:33.038'),('cmsy9tdv1003c2qz1mzo7xak7','cmsy9tdv100392qz12eoxn0ox','cmsy9tdun00192qz1i3ny9igv',1,'2026-08-18 06:17:33.038','2026-08-18 06:17:33.038'),('cmsy9tdv1003d2qz1019wksk6','cmsy9tdv100392qz12eoxn0ox','cmsy9tduo001b2qz1ptmolp1i',1,'2026-08-18 06:17:33.038','2026-08-18 06:17:33.038'),('cmsy9tdv1003e2qz10yfq4gwh','cmsy9tdv100392qz12eoxn0ox','cmsy9tduo001d2qz1kb51evht',1,'2026-08-18 06:17:33.038','2026-08-18 06:17:33.038'),('cmsy9tdv1003f2qz1xbwqos0w','cmsy9tdv100392qz12eoxn0ox','cmsy9tdup001f2qz1dwalapza',1,'2026-08-18 06:17:33.038','2026-08-18 06:17:33.038'),('cmsy9tdv1003g2qz1uwkf66k5','cmsy9tdv100392qz12eoxn0ox','cmsy9tdup001h2qz1vvffy621',1,'2026-08-18 06:17:33.038','2026-08-18 06:17:33.038'),('cmsy9tdv1003h2qz13yvk62w4','cmsy9tdv100392qz12eoxn0ox','cmsy9tduq001j2qz10oyvw4n2',1,'2026-08-18 06:17:33.038','2026-08-18 06:17:33.038'),('cmsy9tdv1003i2qz1pphbq70j','cmsy9tdv100392qz12eoxn0ox','cmsy9tduq001l2qz1ze9t6mz1',1,'2026-08-18 06:17:33.038','2026-08-18 06:17:33.038'),('cmsy9tdv1003j2qz1s1t1fodi','cmsy9tdv100392qz12eoxn0ox','cmsy9tduq001n2qz1ojv43f87',1,'2026-08-18 06:17:33.038','2026-08-18 06:17:33.038'),('cmsy9tdv1003k2qz1q0137nh8','cmsy9tdv100392qz12eoxn0ox','cmsy9tdur001p2qz15lsio0x4',1,'2026-08-18 06:17:33.038','2026-08-18 06:17:33.038'),('cmsy9tdv1003l2qz11o47xetc','cmsy9tdv100392qz12eoxn0ox','cmsy9tdus001r2qz1ajftn0vm',1,'2026-08-18 06:17:33.038','2026-08-18 06:17:33.038'),('cmsy9tdv1003m2qz1xem4p7q5','cmsy9tdv100392qz12eoxn0ox','cmsy9tdus001t2qz169569kol',1,'2026-08-18 06:17:33.038','2026-08-18 06:17:33.038'),('cmsy9tdv1003n2qz1luoitc2i','cmsy9tdv100392qz12eoxn0ox','cmsy9tduu001v2qz1b0pqodk3',1,'2026-08-18 06:17:33.038','2026-08-18 06:17:33.038'),('cmsy9tdv2003p2qz1ejrah1pk','cmsy9tdv2003o2qz1xgy6c1my','cmsy9tdul00152qz1nvfnvtqs',1,'2026-08-18 06:17:33.039','2026-08-18 06:17:33.039'),('cmsy9tdv2003q2qz1oq2i8q01','cmsy9tdv2003o2qz1xgy6c1my','cmsy9tdum00172qz1jaei28wd',1,'2026-08-18 06:17:33.039','2026-08-18 06:17:33.039'),('cmsy9tdv2003r2qz1fl0w4so3','cmsy9tdv2003o2qz1xgy6c1my','cmsy9tdun00192qz1i3ny9igv',1,'2026-08-18 06:17:33.039','2026-08-18 06:17:33.039'),('cmsy9tdv2003s2qz1nnrif8ex','cmsy9tdv2003o2qz1xgy6c1my','cmsy9tduo001b2qz1ptmolp1i',1,'2026-08-18 06:17:33.039','2026-08-18 06:17:33.039'),('cmsy9tdv2003t2qz12c37yews','cmsy9tdv2003o2qz1xgy6c1my','cmsy9tduo001d2qz1kb51evht',1,'2026-08-18 06:17:33.039','2026-08-18 06:17:33.039'),('cmsy9tdv2003u2qz1e64lvhx8','cmsy9tdv2003o2qz1xgy6c1my','cmsy9tdup001f2qz1dwalapza',1,'2026-08-18 06:17:33.039','2026-08-18 06:17:33.039'),('cmsy9tdv2003v2qz16f98e93p','cmsy9tdv2003o2qz1xgy6c1my','cmsy9tdup001h2qz1vvffy621',1,'2026-08-18 06:17:33.039','2026-08-18 06:17:33.039'),('cmsy9tdv2003w2qz1hta2lc7b','cmsy9tdv2003o2qz1xgy6c1my','cmsy9tduq001j2qz10oyvw4n2',1,'2026-08-18 06:17:33.039','2026-08-18 06:17:33.039'),('cmsy9tdv2003x2qz1lpzl7z6q','cmsy9tdv2003o2qz1xgy6c1my','cmsy9tduq001l2qz1ze9t6mz1',1,'2026-08-18 06:17:33.039','2026-08-18 06:17:33.039'),('cmsy9tdv2003y2qz196xelvyl','cmsy9tdv2003o2qz1xgy6c1my','cmsy9tduq001n2qz1ojv43f87',1,'2026-08-18 06:17:33.039','2026-08-18 06:17:33.039'),('cmsy9tdv2003z2qz1zes26eg5','cmsy9tdv2003o2qz1xgy6c1my','cmsy9tdur001p2qz15lsio0x4',1,'2026-08-18 06:17:33.039','2026-08-18 06:17:33.039'),('cmsy9tdv200402qz1v7h6wjn2','cmsy9tdv2003o2qz1xgy6c1my','cmsy9tdus001r2qz1ajftn0vm',1,'2026-08-18 06:17:33.039','2026-08-18 06:17:33.039'),('cmsy9tdv200412qz1esurrqvt','cmsy9tdv2003o2qz1xgy6c1my','cmsy9tdus001t2qz169569kol',1,'2026-08-18 06:17:33.039','2026-08-18 06:17:33.039'),('cmsy9tdv200422qz1sgpahib3','cmsy9tdv2003o2qz1xgy6c1my','cmsy9tduu001v2qz1b0pqodk3',1,'2026-08-18 06:17:33.039','2026-08-18 06:17:33.039');
/*!40000 ALTER TABLE `category_serviceability` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cities`
--

DROP TABLE IF EXISTS `cities`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cities` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `state_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `district` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `cities_slug_key` (`slug`),
  UNIQUE KEY `cities_state_id_name_key` (`state_id`,`name`),
  KEY `cities_state_id_active_idx` (`state_id`,`active`),
  CONSTRAINT `cities_state_id_fkey` FOREIGN KEY (`state_id`) REFERENCES `states` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cities`
--

LOCK TABLES `cities` WRITE;
/*!40000 ALTER TABLE `cities` DISABLE KEYS */;
INSERT INTO `cities` VALUES ('cmsy9tduk00132qz15rocqo00','cmsy9tduj00112qz1mgl1zir8','Mysuru','mysuru','Mysuru',1,'2026-08-18 06:17:33.021','2026-08-18 06:17:33.021');
/*!40000 ALTER TABLE `cities` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customer_addresses`
--

DROP TABLE IF EXISTS `customer_addresses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `customer_addresses` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `label` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `recipient_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `mobile` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
  `house_building` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `street` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `landmark` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `locality` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `city` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `state` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `pincode` char(6) COLLATE utf8mb4_unicode_ci NOT NULL,
  `latitude` decimal(10,7) DEFAULT NULL,
  `longitude` decimal(10,7) DEFAULT NULL,
  `is_default` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  `deleted_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `customer_addresses_customer_id_is_default_idx` (`customer_id`,`is_default`),
  KEY `customer_addresses_pincode_idx` (`pincode`),
  CONSTRAINT `customer_addresses_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customer_addresses`
--

LOCK TABLES `customer_addresses` WRITE;
/*!40000 ALTER TABLE `customer_addresses` DISABLE KEYS */;
INSERT INTO `customer_addresses` VALUES ('cmsy9tdw0007k2qz1s03fhl4h','cmsy9tdui00102qz1q2zxzs1t','Home','Development Customer','9000000001','42, 2nd Main',NULL,NULL,'Kuvempunagar','Mysuru','Karnataka','570012',NULL,NULL,1,'2026-08-18 06:17:33.072','2026-08-18 06:17:33.072',NULL),('cmsy9tdw1007n2qz1azyhtkmk','cmsy9tdw0007l2qz1ysreywic','Home','Asha Rao','9000000011','18, Temple Road',NULL,NULL,'Vijayanagar','Mysuru','Karnataka','570017',NULL,NULL,1,'2026-08-18 06:17:33.074','2026-08-18 06:17:33.074',NULL),('cmsy9tdw2007q2qz168am4y6p','cmsy9tdw1007o2qz1pbg564hz','Apartment','Meera Hegde','9000000012','B-304, Lakeview Residency',NULL,NULL,'Hebbal','Mysuru','Karnataka','570016',NULL,NULL,1,'2026-08-18 06:17:33.075','2026-08-18 06:17:33.075',NULL),('cmsy9tdw3007t2qz17a729jrk','cmsy9tdw3007r2qz1i7edzlv5','Home','Rohan Prasad','9000000013','7, Market Cross',NULL,NULL,'Mysuru Central','Mysuru','Karnataka','570001',NULL,NULL,1,'2026-08-18 06:17:33.076','2026-08-18 06:17:33.076',NULL);
/*!40000 ALTER TABLE `customer_addresses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customers`
--

DROP TABLE IF EXISTS `customers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `customers` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `mobile` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
  `mobile_verified` tinyint(1) NOT NULL DEFAULT '0',
  `email` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `profile_image` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE','SUSPENDED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `last_login_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  `deleted_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `customers_mobile_key` (`mobile`),
  UNIQUE KEY `customers_email_key` (`email`),
  KEY `customers_status_idx` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customers`
--

LOCK TABLES `customers` WRITE;
/*!40000 ALTER TABLE `customers` DISABLE KEYS */;
INSERT INTO `customers` VALUES ('cmsy9tdui00102qz1q2zxzs1t','Development Customer','9000000001',1,'customer@whyx.local',NULL,'ACTIVE',NULL,'2026-08-18 06:17:33.019','2026-08-18 06:17:33.019',NULL),('cmsy9tdw0007l2qz1ysreywic','Asha Rao','9000000011',1,'asha.rao@whyx.local',NULL,'ACTIVE',NULL,'2026-08-18 06:17:33.073','2026-08-18 06:17:33.073',NULL),('cmsy9tdw1007o2qz1pbg564hz','Meera Hegde','9000000012',1,'meera.hegde@whyx.local',NULL,'ACTIVE',NULL,'2026-08-18 06:17:33.074','2026-08-18 06:17:33.074',NULL),('cmsy9tdw3007r2qz1i7edzlv5','Rohan Prasad','9000000013',1,'rohan.prasad@whyx.local',NULL,'ACTIVE',NULL,'2026-08-18 06:17:33.075','2026-08-18 06:17:33.075',NULL);
/*!40000 ALTER TABLE `customers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `employee_services`
--

DROP TABLE IF EXISTS `employee_services`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `employee_services` (
  `employee_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`employee_id`,`service_id`),
  KEY `employee_services_service_id_idx` (`service_id`),
  CONSTRAINT `employee_services_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `employee_services_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `employee_services`
--

LOCK TABLES `employee_services` WRITE;
/*!40000 ALTER TABLE `employee_services` DISABLE KEYS */;
INSERT INTO `employee_services` VALUES ('cmsy9tduu001x2qz14m341lvo','cmsy9tdv400442qz1ae52gykq','2026-08-18 06:17:33.059'),('cmsy9tduu001x2qz14m341lvo','cmsy9tdv6004k2qz1a7ue7kr8','2026-08-18 06:17:33.059'),('cmsy9tduu001x2qz14m341lvo','cmsy9tdv700502qz1qkggkyfz','2026-08-18 06:17:33.059'),('cmsy9tduu001x2qz14m341lvo','cmsy9tdv9005g2qz1wecu1v92','2026-08-18 06:17:33.059'),('cmsy9tduu001x2qz14m341lvo','cmsy9tdvc005w2qz1alx78s03','2026-08-18 06:17:33.059'),('cmsy9tduw001z2qz14l6nvbf1','cmsy9tdv400442qz1ae52gykq','2026-08-18 06:17:33.059'),('cmsy9tduw001z2qz14l6nvbf1','cmsy9tdv6004k2qz1a7ue7kr8','2026-08-18 06:17:33.059'),('cmsy9tduw001z2qz14l6nvbf1','cmsy9tdv700502qz1qkggkyfz','2026-08-18 06:17:33.059'),('cmsy9tduw001z2qz14l6nvbf1','cmsy9tdv9005g2qz1wecu1v92','2026-08-18 06:17:33.059'),('cmsy9tduw001z2qz14l6nvbf1','cmsy9tdvc005w2qz1alx78s03','2026-08-18 06:17:33.059');
/*!40000 ALTER TABLE `employee_services` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `employee_skills`
--

DROP TABLE IF EXISTS `employee_skills`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `employee_skills` (
  `employee_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `skill_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`employee_id`,`skill_id`),
  KEY `employee_skills_skill_id_idx` (`skill_id`),
  CONSTRAINT `employee_skills_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `employee_skills_skill_id_fkey` FOREIGN KEY (`skill_id`) REFERENCES `skills` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `employee_skills`
--

LOCK TABLES `employee_skills` WRITE;
/*!40000 ALTER TABLE `employee_skills` DISABLE KEYS */;
INSERT INTO `employee_skills` VALUES ('cmsy9tduu001x2qz14m341lvo','cmsy9tdvl006v2qz1twvvejtp','2026-08-18 06:17:33.059'),('cmsy9tduw001z2qz14l6nvbf1','cmsy9tdvl006v2qz1twvvejtp','2026-08-18 06:17:33.059');
/*!40000 ALTER TABLE `employee_skills` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `employees`
--

DROP TABLE IF EXISTS `employees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `employees` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `system_user_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `employee_code` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `employment_type` enum('IN_HOUSE','THIRD_PARTY') COLLATE utf8mb4_unicode_ci NOT NULL,
  `profile_image` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `joining_date` date DEFAULT NULL,
  `address` text COLLATE utf8mb4_unicode_ci,
  `city_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `pincode_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `service_radius_km` int DEFAULT NULL,
  `available` tinyint(1) NOT NULL DEFAULT '1',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `notes` text COLLATE utf8mb4_unicode_ci,
  `payout_rule` json DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  `deleted_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `employees_system_user_id_key` (`system_user_id`),
  UNIQUE KEY `employees_employee_code_key` (`employee_code`),
  KEY `employees_city_id_active_available_idx` (`city_id`,`active`,`available`),
  KEY `employees_pincode_id_active_available_idx` (`pincode_id`,`active`,`available`),
  KEY `employees_employment_type_active_idx` (`employment_type`,`active`),
  CONSTRAINT `employees_city_id_fkey` FOREIGN KEY (`city_id`) REFERENCES `cities` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `employees_pincode_id_fkey` FOREIGN KEY (`pincode_id`) REFERENCES `pincodes` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `employees_system_user_id_fkey` FOREIGN KEY (`system_user_id`) REFERENCES `system_users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `employees`
--

LOCK TABLES `employees` WRITE;
/*!40000 ALTER TABLE `employees` DISABLE KEYS */;
INSERT INTO `employees` VALUES ('cmsy9tduu001x2qz14m341lvo','cmsy9tdug000y2qz1k1ydhdwd','WHYX-E-001','IN_HOUSE',NULL,NULL,NULL,'cmsy9tduk00132qz15rocqo00','cmsy9tdul00152qz1nvfnvtqs',NULL,1,1,NULL,NULL,'2026-08-18 06:17:33.031','2026-08-18 06:17:33.031',NULL),('cmsy9tduw001z2qz14l6nvbf1','cmsy9tduh000z2qz1lmsf2480','WHYX-C-001','THIRD_PARTY',NULL,NULL,NULL,'cmsy9tduk00132qz15rocqo00','cmsy9tdum00172qz1jaei28wd',NULL,1,1,NULL,'{\"type\": \"PERCENTAGE\", \"percentageBps\": 7000}','2026-08-18 06:17:33.032','2026-08-18 06:17:33.032',NULL);
/*!40000 ALTER TABLE `employees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `invoices`
--

DROP TABLE IF EXISTS `invoices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `invoices` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `invoice_number` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_request_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `billing_snapshot` json NOT NULL,
  `line_items` json NOT NULL,
  `subtotal_paise` int NOT NULL,
  `discount_paise` int NOT NULL,
  `tax_paise` int NOT NULL,
  `total_paise` int NOT NULL,
  `amount_paid_paise` int NOT NULL,
  `outstanding_paise` int NOT NULL,
  `status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `issue_date` date NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `invoices_invoice_number_key` (`invoice_number`),
  UNIQUE KEY `invoices_service_request_id_key` (`service_request_id`),
  CONSTRAINT `invoices_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `invoices`
--

LOCK TABLES `invoices` WRITE;
/*!40000 ALTER TABLE `invoices` DISABLE KEYS */;
/*!40000 ALTER TABLE `invoices` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `media_assets`
--

DROP TABLE IF EXISTS `media_assets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `media_assets` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `storage_key` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `purpose` enum('QUOTE','SERVICE_BEFORE','SERVICE_DURING','SERVICE_AFTER','CATEGORY','SERVICE','DOCUMENT','EMPLOYEE') COLLATE utf8mb4_unicode_ci NOT NULL,
  `media_type` enum('IMAGE','DOCUMENT') COLLATE utf8mb4_unicode_ci NOT NULL,
  `mime_type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `extension` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `size_bytes` int NOT NULL,
  `checksum_sha256` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `uploader_type` enum('CUSTOMER','SYSTEM_USER') COLLATE utf8mb4_unicode_ci NOT NULL,
  `uploader_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `claimed_by_type` enum('SERVICE_PHOTO','QUOTE_REQUEST') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `claimed_by_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `claimed_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `media_assets_storage_key_key` (`storage_key`),
  KEY `media_assets_uploader_type_uploader_id_purpose_claimed_at_idx` (`uploader_type`,`uploader_id`,`purpose`,`claimed_at`),
  KEY `media_assets_claimed_by_type_claimed_by_id_idx` (`claimed_by_type`,`claimed_by_id`),
  CONSTRAINT `media_assets_claim_consistency_check` CHECK ((((`claimed_at` is null) and (`claimed_by_type` is null) and (`claimed_by_id` is null)) or ((`claimed_at` is not null) and (`claimed_by_type` is not null) and (`claimed_by_id` is not null))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `media_assets`
--

LOCK TABLES `media_assets` WRITE;
/*!40000 ALTER TABLE `media_assets` DISABLE KEYS */;
INSERT INTO `media_assets` VALUES ('cmsy9tdwb00822qz1d5gxzqd5','quote/2026/08/seed-furniture-damage.webp','QUOTE','IMAGE','image/webp','webp',109616,'0b293da040631fc003c315be3388ea0a71019d57ed97c92849373fc3c272a3e9','CUSTOMER','cmsy9tdw0007l2qz1ysreywic','QUOTE_REQUEST','cmsy9tdw5007v2qz1ngukn4y0','2026-08-18 06:17:33.082','2026-08-18 06:17:33.083','2026-08-18 06:17:33.083');
/*!40000 ALTER TABLE `media_assets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notification_attempts`
--

DROP TABLE IF EXISTS `notification_attempts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notification_attempts` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `notification_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `attempt_number` int NOT NULL,
  `provider` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('QUEUED','SENT','FAILED','READ') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'QUEUED',
  `provider_message_id` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `error` text COLLATE utf8mb4_unicode_ci,
  `metadata` json DEFAULT NULL,
  `attempted_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `completed_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `notification_attempts_notification_id_attempt_number_key` (`notification_id`,`attempt_number`),
  KEY `notification_attempts_status_attempted_at_idx` (`status`,`attempted_at`),
  CONSTRAINT `notification_attempts_notification_id_fkey` FOREIGN KEY (`notification_id`) REFERENCES `notifications` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notification_attempts`
--

LOCK TABLES `notification_attempts` WRITE;
/*!40000 ALTER TABLE `notification_attempts` DISABLE KEYS */;
INSERT INTO `notification_attempts` VALUES ('cmsy9tdxb00a82qz1a1piacq6','cmsy9tdxb00a62qz1b8uwtodj',1,'whyx-in-app','SENT',NULL,NULL,'{\"seeded\": true}','2026-08-18 06:17:33.120','2026-08-18 06:17:33.119'),('cmsy9tdxd00ac2qz1ishxbb1r','cmsy9tdxc00aa2qz1r4p7rpod',1,'seed-sms','SENT',NULL,NULL,'{\"seeded\": true}','2026-08-18 06:17:33.121','2026-08-18 06:17:33.121'),('cmsy9tdxe00ag2qz1nfggickm','cmsy9tdxe00ae2qz1fzvb16tv',1,'seed-email','SENT',NULL,NULL,'{\"seeded\": true}','2026-08-18 06:17:33.123','2026-08-18 06:17:33.122');
/*!40000 ALTER TABLE `notification_attempts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `recipient_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `actor_type` enum('CUSTOMER','SYSTEM_USER') COLLATE utf8mb4_unicode_ci NOT NULL,
  `event` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `channel` enum('IN_APP','EMAIL','SMS','WHATSAPP','PUSH') COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `body` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `payload` json DEFAULT NULL,
  `status` enum('QUEUED','SENT','FAILED','READ') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'QUEUED',
  `sent_at` datetime(3) DEFAULT NULL,
  `read_at` datetime(3) DEFAULT NULL,
  `error` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `notifications_recipient_id_actor_type_status_created_at_idx` (`recipient_id`,`actor_type`,`status`,`created_at`),
  KEY `notifications_customer_id_fkey` (`customer_id`),
  CONSTRAINT `notifications_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
INSERT INTO `notifications` VALUES ('cmsy9tdxb00a62qz1b8uwtodj','cmsy9tdw0007l2qz1ysreywic','cmsy9tdw0007l2qz1ysreywic','CUSTOMER','BOOKING_CONFIRMED','IN_APP','Booking confirmed','Your WhyX visit has been confirmed.','{\"seeded\": true}','READ','2026-08-18 06:17:33.119','2026-08-18 06:17:33.119',NULL,'2026-08-18 06:17:33.119','2026-08-18 06:17:33.119'),('cmsy9tdxc00aa2qz1r4p7rpod','cmsy9tdw0007l2qz1ysreywic','cmsy9tdw0007l2qz1ysreywic','CUSTOMER','PROFESSIONAL_ASSIGNED','SMS','Professional assigned','A verified WhyX professional is assigned to your visit.','{\"seeded\": true}','SENT','2026-08-18 06:17:33.120',NULL,NULL,'2026-08-18 06:17:33.121','2026-08-18 06:17:33.121'),('cmsy9tdxe00ae2qz1fzvb16tv','cmsy9tdw0007l2qz1ysreywic','cmsy9tdw0007l2qz1ysreywic','CUSTOMER','QUOTE_UNDER_REVIEW','EMAIL','Quotation request under review','Your evidence is being reviewed by the WhyX operations team.','{\"seeded\": true}','SENT','2026-08-18 06:17:33.122',NULL,NULL,'2026-08-18 06:17:33.122','2026-08-18 06:17:33.122');
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `otp_requests`
--

DROP TABLE IF EXISTS `otp_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `otp_requests` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `mobile` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
  `actor_type` enum('CUSTOMER','SYSTEM_USER') COLLATE utf8mb4_unicode_ci NOT NULL,
  `purpose` enum('LOGIN','REGISTRATION','MOBILE_VERIFICATION','SENSITIVE_ACTION') COLLATE utf8mb4_unicode_ci NOT NULL,
  `otp_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` datetime(3) NOT NULL,
  `resend_after` datetime(3) NOT NULL,
  `attempts` int NOT NULL DEFAULT '0',
  `max_attempts` int NOT NULL DEFAULT '5',
  `consumed_at` datetime(3) DEFAULT NULL,
  `request_ip_hash` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `otp_requests_mobile_actor_type_purpose_created_at_idx` (`mobile`,`actor_type`,`purpose`,`created_at`),
  KEY `otp_requests_expires_at_idx` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `otp_requests`
--

LOCK TABLES `otp_requests` WRITE;
/*!40000 ALTER TABLE `otp_requests` DISABLE KEYS */;
/*!40000 ALTER TABLE `otp_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment_transactions`
--

DROP TABLE IF EXISTS `payment_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_transactions` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payment_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `idempotency_key` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `from_status` enum('PENDING','INITIATED','AUTHORIZED','CAPTURED','FAILED','CANCELLED','REFUND_PENDING','REFUNDED','PARTIALLY_REFUNDED') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `to_status` enum('PENDING','INITIATED','AUTHORIZED','CAPTURED','FAILED','CANCELLED','REFUND_PENDING','REFUNDED','PARTIALLY_REFUNDED') COLLATE utf8mb4_unicode_ci NOT NULL,
  `provider_transaction_id` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `amount_paise` int NOT NULL,
  `metadata` json DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `payment_transactions_idempotency_key_key` (`idempotency_key`),
  KEY `payment_transactions_payment_id_created_at_idx` (`payment_id`,`created_at`),
  CONSTRAINT `payment_transactions_payment_id_fkey` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_transactions`
--

LOCK TABLES `payment_transactions` WRITE;
/*!40000 ALTER TABLE `payment_transactions` DISABLE KEYS */;
INSERT INTO `payment_transactions` VALUES ('cmsy9tdwl008i2qz1tcgg0u3k','cmsy9tdwk008g2qz199xc0pch','seed-payment:WHYX-SR-SEED-001','PENDING','CAPTURED','seed-whyx-sr-seed-001',41182,'{\"seeded\": true}','2026-08-18 06:17:33.094','2026-08-18 06:17:33.094'),('cmsy9tdws008u2qz1orsh1gic','cmsy9tdwr008s2qz1g2a76sih','seed-payment:WHYX-SR-SEED-002','PENDING','CAPTURED','seed-whyx-sr-seed-002',294882,'{\"seeded\": true}','2026-08-18 06:17:33.100','2026-08-18 06:17:33.100'),('cmsy9tdww00962qz10x97b45t','cmsy9tdwv00942qz1vf8dookn','seed-payment:WHYX-SR-SEED-003','PENDING','CAPTURED','seed-whyx-sr-seed-003',35282,'{\"seeded\": true}','2026-08-18 06:17:33.104','2026-08-18 06:17:33.104'),('cmsy9tdx0009i2qz1diu38f7l','cmsy9tdx0009g2qz15i521n18','seed-payment:WHYX-SR-SEED-004','PENDING','CAPTURED','seed-whyx-sr-seed-004',35282,'{\"seeded\": true}','2026-08-18 06:17:33.109','2026-08-18 06:17:33.109'),('cmsy9tdx6009u2qz15sdm5ces','cmsy9tdx5009s2qz1hwitejce','seed-payment:WHYX-SR-SEED-005','PENDING','CAPTURED','seed-whyx-sr-seed-005',412882,'{\"seeded\": true}','2026-08-18 06:17:33.114','2026-08-18 06:17:33.114'),('cmsy9tdx900a42qz1jjvabtym','cmsy9tdx900a22qz1ud7bwr6m','seed-payment:WHYX-SR-SEED-006','PENDING','INITIATED','seed-whyx-sr-seed-006',47082,'{\"seeded\": true}','2026-08-18 06:17:33.118','2026-08-18 06:17:33.118');
/*!40000 ALTER TABLE `payment_transactions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payments`
--

DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reference` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_request_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `amount_paise` int NOT NULL,
  `currency` char(3) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `provider` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `provider_transaction_id` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `method` enum('ONLINE_GATEWAY','UPI','CARD','NET_BANKING','CASH','MANUAL','WALLET') COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('PENDING','INITIATED','AUTHORIZED','CAPTURED','FAILED','CANCELLED','REFUND_PENDING','REFUNDED','PARTIALLY_REFUNDED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `reconciliation_status` enum('PENDING','MATCHED','MISMATCH') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `provider_metadata` json DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `payments_reference_key` (`reference`),
  KEY `payments_service_request_id_status_idx` (`service_request_id`,`status`),
  KEY `payments_customer_id_status_created_at_idx` (`customer_id`,`status`,`created_at`),
  CONSTRAINT `payments_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `payments_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payments`
--

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
INSERT INTO `payments` VALUES ('cmsy9tdwk008g2qz199xc0pch','WHYX-PAY-SEED-001','cmsy9tdwh008a2qz1c90f1dil','cmsy9tdw0007l2qz1ysreywic',41182,'INR','development','seed-whyx-sr-seed-001','UPI','CAPTURED','MATCHED','{\"seeded\": true}','2026-08-18 06:17:33.093','2026-08-18 06:17:33.093'),('cmsy9tdwr008s2qz1g2a76sih','WHYX-PAY-SEED-002','cmsy9tdwn008k2qz1dkev48ee','cmsy9tdw1007o2qz1pbg564hz',294882,'INR','development','seed-whyx-sr-seed-002','UPI','CAPTURED','MATCHED','{\"seeded\": true}','2026-08-18 06:17:33.100','2026-08-18 06:17:33.100'),('cmsy9tdwv00942qz1vf8dookn','WHYX-PAY-SEED-003','cmsy9tdwt008w2qz15ucy4atj','cmsy9tdw3007r2qz1i7edzlv5',35282,'INR','development','seed-whyx-sr-seed-003','UPI','CAPTURED','MATCHED','{\"seeded\": true}','2026-08-18 06:17:33.104','2026-08-18 06:17:33.104'),('cmsy9tdx0009g2qz15i521n18','WHYX-PAY-SEED-004','cmsy9tdwx00982qz11j3pzm3r','cmsy9tdui00102qz1q2zxzs1t',35282,'INR','development','seed-whyx-sr-seed-004','UPI','CAPTURED','MATCHED','{\"seeded\": true}','2026-08-18 06:17:33.108','2026-08-18 06:17:33.108'),('cmsy9tdx5009s2qz1hwitejce','WHYX-PAY-SEED-005','cmsy9tdx1009k2qz1zo78u1o1','cmsy9tdw1007o2qz1pbg564hz',412882,'INR','development','seed-whyx-sr-seed-005','UPI','CAPTURED','MATCHED','{\"seeded\": true}','2026-08-18 06:17:33.113','2026-08-18 06:17:33.113'),('cmsy9tdx900a22qz1ud7bwr6m','WHYX-PAY-SEED-006','cmsy9tdx7009w2qz1kvuhioa9','cmsy9tdw3007r2qz1i7edzlv5',47082,'INR','development','seed-whyx-sr-seed-006','ONLINE_GATEWAY','INITIATED','PENDING','{\"seeded\": true}','2026-08-18 06:17:33.117','2026-08-18 06:17:33.117');
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `permissions`
--

DROP TABLE IF EXISTS `permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `permissions` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `key` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `permissions_key_key` (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `permissions`
--

LOCK TABLES `permissions` WRITE;
/*!40000 ALTER TABLE `permissions` DISABLE KEYS */;
INSERT INTO `permissions` VALUES ('cmsy9tdtn00072qz1imjtf584','dashboard.view','dashboard view','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdtp00082qz1ad7jddsa','payments.reconcile','payments reconcile','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdtq00092qz1cj8ah9z4','notifications.manage','notifications manage','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdtr000a2qz1zaorwov1','users.read','users read','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdtr000b2qz1t9h6c9d2','bookings.read','bookings read','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdtr000c2qz17p0ow8wg','users.write','users write','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdts000d2qz11g5j3dke','quotes.manage','quotes manage','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdts000e2qz1nv5fcauo','payments.manage','payments manage','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdts000f2qz130n5qkl5','payments.read','payments read','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdts000g2qz1i12lztlm','locations.write','locations write','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdts000h2qz1duqjnqa0','locations.read','locations read','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdts000i2qz1rilb9pa4','catalogue.write','catalogue write','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdts000j2qz1jv0seldm','bookings.assign','bookings assign','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdts000k2qz19lpcyti0','catalogue.read','catalogue read','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdts000l2qz1fo5ydcko','quotes.read','quotes read','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdtt000m2qz1211rf9g3','audit.read','audit read','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdtt000n2qz16pqke2uj','notifications.read','notifications read','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdtt000o2qz1egd4wuzr','customers.read','customers read','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdtt000p2qz1ria9cws3','workforce.read','workforce read','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdtt000q2qz1mprtbx1f','customers.write','customers write','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdtt000r2qz1ywhwfncd','payments.refund','payments refund','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdtt000s2qz15znpkens','settings.read','settings read','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdtt000t2qz1xzyvtk0z','workforce.write','workforce write','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdtu000u2qz1tnl4c7zi','settings.write','settings write','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988'),('cmsy9tdtu000v2qz1behpyx1b','bookings.manage','bookings manage','2026-08-18 06:17:32.988','2026-08-18 06:17:32.988');
/*!40000 ALTER TABLE `permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pincodes`
--

DROP TABLE IF EXISTS `pincodes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pincodes` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `city_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` char(6) COLLATE utf8mb4_unicode_ci NOT NULL,
  `locality` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `pincodes_code_key` (`code`),
  KEY `pincodes_city_id_active_idx` (`city_id`,`active`),
  CONSTRAINT `pincodes_city_id_fkey` FOREIGN KEY (`city_id`) REFERENCES `cities` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pincodes`
--

LOCK TABLES `pincodes` WRITE;
/*!40000 ALTER TABLE `pincodes` DISABLE KEYS */;
INSERT INTO `pincodes` VALUES ('cmsy9tdul00152qz1nvfnvtqs','cmsy9tduk00132qz15rocqo00','570001','Mysuru Central',1,'2026-08-18 06:17:33.022','2026-08-18 06:17:33.022'),('cmsy9tdum00172qz1jaei28wd','cmsy9tduk00132qz15rocqo00','570002','Gokulam',1,'2026-08-18 06:17:33.023','2026-08-18 06:17:33.023'),('cmsy9tdun00192qz1i3ny9igv','cmsy9tduk00132qz15rocqo00','570004','Chamundipuram',1,'2026-08-18 06:17:33.023','2026-08-18 06:17:33.023'),('cmsy9tduo001b2qz1ptmolp1i','cmsy9tduk00132qz15rocqo00','570005','Saraswathipuram',1,'2026-08-18 06:17:33.024','2026-08-18 06:17:33.024'),('cmsy9tduo001d2qz1kb51evht','cmsy9tduk00132qz15rocqo00','570006','Ashokapuram',1,'2026-08-18 06:17:33.025','2026-08-18 06:17:33.025'),('cmsy9tdup001f2qz1dwalapza','cmsy9tduk00132qz15rocqo00','570008','Jayanagar',1,'2026-08-18 06:17:33.025','2026-08-18 06:17:33.025'),('cmsy9tdup001h2qz1vvffy621','cmsy9tduk00132qz15rocqo00','570009','Jayalakshmipuram',1,'2026-08-18 06:17:33.025','2026-08-18 06:17:33.025'),('cmsy9tduq001j2qz10oyvw4n2','cmsy9tduk00132qz15rocqo00','570012','Kuvempunagar',1,'2026-08-18 06:17:33.026','2026-08-18 06:17:33.026'),('cmsy9tduq001l2qz1ze9t6mz1','cmsy9tduk00132qz15rocqo00','570016','Hebbal',1,'2026-08-18 06:17:33.026','2026-08-18 06:17:33.026'),('cmsy9tduq001n2qz1ojv43f87','cmsy9tduk00132qz15rocqo00','570017','Vijayanagar',1,'2026-08-18 06:17:33.027','2026-08-18 06:17:33.027'),('cmsy9tdur001p2qz15lsio0x4','cmsy9tduk00132qz15rocqo00','570018','Ramakrishnanagar',1,'2026-08-18 06:17:33.027','2026-08-18 06:17:33.027'),('cmsy9tdus001r2qz1ajftn0vm','cmsy9tduk00132qz15rocqo00','570022','Bogadi',1,'2026-08-18 06:17:33.028','2026-08-18 06:17:33.028'),('cmsy9tdus001t2qz169569kol','cmsy9tduk00132qz15rocqo00','570023','Alanahalli',1,'2026-08-18 06:17:33.028','2026-08-18 06:17:33.028'),('cmsy9tduu001v2qz1b0pqodk3','cmsy9tduk00132qz15rocqo00','570026','Bannur Road',1,'2026-08-18 06:17:33.030','2026-08-18 06:17:33.030');
/*!40000 ALTER TABLE `pincodes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `quotation_items`
--

DROP TABLE IF EXISTS `quotation_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `quotation_items` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `revision_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quantity` int NOT NULL DEFAULT '1',
  `unit_price_paise` int NOT NULL,
  `tax_rate_bps` int NOT NULL,
  `line_subtotal_paise` int NOT NULL,
  `line_tax_paise` int NOT NULL,
  `line_total_paise` int NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `quotation_items_revision_id_idx` (`revision_id`),
  CONSTRAINT `quotation_items_revision_id_fkey` FOREIGN KEY (`revision_id`) REFERENCES `quotation_revisions` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `quotation_items`
--

LOCK TABLES `quotation_items` WRITE;
/*!40000 ALTER TABLE `quotation_items` DISABLE KEYS */;
/*!40000 ALTER TABLE `quotation_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `quotation_revisions`
--

DROP TABLE IF EXISTS `quotation_revisions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `quotation_revisions` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quotation_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `revision_number` int NOT NULL,
  `subtotal_paise` int NOT NULL,
  `discount_paise` int NOT NULL DEFAULT '0',
  `tax_paise` int NOT NULL,
  `total_paise` int NOT NULL,
  `currency` char(3) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `terms` text COLLATE utf8mb4_unicode_ci,
  `valid_until` datetime(3) DEFAULT NULL,
  `created_by_user_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `quotation_revisions_quotation_id_revision_number_key` (`quotation_id`,`revision_number`),
  CONSTRAINT `quotation_revisions_quotation_id_fkey` FOREIGN KEY (`quotation_id`) REFERENCES `quotations` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `quotation_revisions`
--

LOCK TABLES `quotation_revisions` WRITE;
/*!40000 ALTER TABLE `quotation_revisions` DISABLE KEYS */;
/*!40000 ALTER TABLE `quotation_revisions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `quotation_status_history`
--

DROP TABLE IF EXISTS `quotation_status_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `quotation_status_history` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quote_request_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `from_status` enum('SUBMITTED','UNDER_REVIEW','MORE_INFO_REQUIRED','QUOTED','ACCEPTED','REJECTED','CLOSED') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `to_status` enum('SUBMITTED','UNDER_REVIEW','MORE_INFO_REQUIRED','QUOTED','ACCEPTED','REJECTED','CLOSED') COLLATE utf8mb4_unicode_ci NOT NULL,
  `actor_type` enum('CUSTOMER','SYSTEM_USER') COLLATE utf8mb4_unicode_ci NOT NULL,
  `actor_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reason` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `quotation_status_history_quote_request_id_created_at_idx` (`quote_request_id`,`created_at`),
  CONSTRAINT `quotation_status_history_quote_request_id_fkey` FOREIGN KEY (`quote_request_id`) REFERENCES `quote_requests` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `quotation_status_history`
--

LOCK TABLES `quotation_status_history` WRITE;
/*!40000 ALTER TABLE `quotation_status_history` DISABLE KEYS */;
INSERT INTO `quotation_status_history` VALUES ('cmsy9tdwc00842qz12lvjo8f5','cmsy9tdw5007v2qz1ngukn4y0',NULL,'SUBMITTED','CUSTOMER','cmsy9tdw0007l2qz1ysreywic','Customer submitted request with damage evidence','2026-08-18 06:17:33.085'),('cmsy9tdwf00862qz1evhafrcm','cmsy9tdw5007v2qz1ngukn4y0','SUBMITTED','UNDER_REVIEW','SYSTEM_USER','cmsy9tduc000w2qz192gehf9q','Seeded request ready for admin review','2026-08-18 06:17:33.088');
/*!40000 ALTER TABLE `quotation_status_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `quotations`
--

DROP TABLE IF EXISTS `quotations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `quotations` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quote_request_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `current_revision_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('DRAFT','SENT','ACCEPTED','REJECTED','EXPIRED','SUPERSEDED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'DRAFT',
  `accepted_at` datetime(3) DEFAULT NULL,
  `rejected_at` datetime(3) DEFAULT NULL,
  `rejection_reason` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `quotations_current_revision_id_key` (`current_revision_id`),
  KEY `quotations_quote_request_id_status_idx` (`quote_request_id`,`status`),
  CONSTRAINT `quotations_current_revision_id_fkey` FOREIGN KEY (`current_revision_id`) REFERENCES `quotation_revisions` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `quotations_quote_request_id_fkey` FOREIGN KEY (`quote_request_id`) REFERENCES `quote_requests` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `quotations`
--

LOCK TABLES `quotations` WRITE;
/*!40000 ALTER TABLE `quotations` DISABLE KEYS */;
/*!40000 ALTER TABLE `quotations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `quote_messages`
--

DROP TABLE IF EXISTS `quote_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `quote_messages` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quote_request_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `actor_type` enum('CUSTOMER','SYSTEM_USER') COLLATE utf8mb4_unicode_ci NOT NULL,
  `actor_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `attachments` json DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `quote_messages_quote_request_id_created_at_idx` (`quote_request_id`,`created_at`),
  CONSTRAINT `quote_messages_quote_request_id_fkey` FOREIGN KEY (`quote_request_id`) REFERENCES `quote_requests` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `quote_messages`
--

LOCK TABLES `quote_messages` WRITE;
/*!40000 ALTER TABLE `quote_messages` DISABLE KEYS */;
INSERT INTO `quote_messages` VALUES ('cmsy9tdwg00882qz1euf979we','cmsy9tdw5007v2qz1ngukn4y0','SYSTEM_USER','cmsy9tduc000w2qz192gehf9q','Thank you. The damage photos are clear; our team is preparing the repair scope and warranty terms.','[]','2026-08-18 06:17:33.088','2026-08-18 06:17:33.088');
/*!40000 ALTER TABLE `quote_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `quote_request_answers`
--

DROP TABLE IF EXISTS `quote_request_answers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `quote_request_answers` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quote_request_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `field_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `value` json NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `quote_request_answers_quote_request_id_field_id_key` (`quote_request_id`,`field_id`),
  KEY `quote_request_answers_field_id_fkey` (`field_id`),
  CONSTRAINT `quote_request_answers_field_id_fkey` FOREIGN KEY (`field_id`) REFERENCES `service_custom_fields` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `quote_request_answers_quote_request_id_fkey` FOREIGN KEY (`quote_request_id`) REFERENCES `quote_requests` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `quote_request_answers`
--

LOCK TABLES `quote_request_answers` WRITE;
/*!40000 ALTER TABLE `quote_request_answers` DISABLE KEYS */;
INSERT INTO `quote_request_answers` VALUES ('cmsy9tdw6007x2qz126c55z32','cmsy9tdw5007v2qz1ngukn4y0','cmsy9tdvk006u2qz1r2j1lgu2','[\"quote/2026/08/seed-furniture-damage.webp\"]','2026-08-18 06:17:33.078','2026-08-18 06:17:33.078'),('cmsy9tdw8007z2qz16pyln1u6','cmsy9tdw5007v2qz1ngukn4y0','cmsy9tdvk006s2qz1v0ccdqjg','{\"widthCm\": 52, \"heightCm\": 92, \"lengthCm\": 48}','2026-08-18 06:17:33.080','2026-08-18 06:17:33.080'),('cmsy9tdw800812qz14gniqry2','cmsy9tdw5007v2qz1ngukn4y0','cmsy9tdvj006q2qz1gumt7zgg','\"The dining chair backrest has separated from the frame and two joints are loose.\"','2026-08-18 06:17:33.081','2026-08-18 06:17:33.081');
/*!40000 ALTER TABLE `quote_request_answers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `quote_requests`
--

DROP TABLE IF EXISTS `quote_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `quote_requests` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reference` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `pincode_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `address_snapshot` json NOT NULL,
  `service_snapshot` json NOT NULL,
  `status` enum('SUBMITTED','UNDER_REVIEW','MORE_INFO_REQUIRED','QUOTED','ACCEPTED','REJECTED','CLOSED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'SUBMITTED',
  `rejection_reason` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `quote_requests_reference_key` (`reference`),
  KEY `quote_requests_customer_id_status_created_at_idx` (`customer_id`,`status`,`created_at`),
  KEY `quote_requests_service_id_status_idx` (`service_id`,`status`),
  KEY `quote_requests_pincode_id_status_idx` (`pincode_id`,`status`),
  CONSTRAINT `quote_requests_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `quote_requests_pincode_id_fkey` FOREIGN KEY (`pincode_id`) REFERENCES `pincodes` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `quote_requests_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `quote_requests`
--

LOCK TABLES `quote_requests` WRITE;
/*!40000 ALTER TABLE `quote_requests` DISABLE KEYS */;
INSERT INTO `quote_requests` VALUES ('cmsy9tdw5007v2qz1ngukn4y0','WHYX-QR-SEED-001','cmsy9tdw0007l2qz1ysreywic','cmsy9tdvc005w2qz1alx78s03','cmsy9tduq001n2qz1ojv43f87','{\"city\": \"Mysuru\", \"label\": \"Home\", \"state\": \"Karnataka\", \"mobile\": \"9000000011\", \"street\": null, \"pincode\": \"570017\", \"landmark\": null, \"locality\": \"Vijayanagar\", \"houseBuilding\": \"18, Temple Road\", \"recipientName\": \"Asha Rao\"}','{\"code\": \"FR-CUSTOM\", \"name\": \"Custom Furniture Repair\", \"serviceId\": \"cmsy9tdvc005w2qz1alx78s03\", \"pricingType\": \"CUSTOM_QUOTE\", \"estimatedDurationMinutes\": 120}','UNDER_REVIEW',NULL,'2026-08-18 06:17:33.077','2026-08-18 06:17:33.077');
/*!40000 ALTER TABLE `quote_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `refresh_sessions`
--

DROP TABLE IF EXISTS `refresh_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `refresh_sessions` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `subject_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `actor_type` enum('CUSTOMER','SYSTEM_USER') COLLATE utf8mb4_unicode_ci NOT NULL,
  `token_hash` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` datetime(3) NOT NULL,
  `revoked_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `refresh_sessions_token_hash_key` (`token_hash`),
  KEY `refresh_sessions_subject_id_actor_type_idx` (`subject_id`,`actor_type`),
  KEY `refresh_sessions_expires_at_idx` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `refresh_sessions`
--

LOCK TABLES `refresh_sessions` WRITE;
/*!40000 ALTER TABLE `refresh_sessions` DISABLE KEYS */;
/*!40000 ALTER TABLE `refresh_sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `refunds`
--

DROP TABLE IF EXISTS `refunds`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `refunds` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payment_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reference` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `amount_paise` int NOT NULL,
  `status` enum('PENDING','INITIATED','AUTHORIZED','CAPTURED','FAILED','CANCELLED','REFUND_PENDING','REFUNDED','PARTIALLY_REFUNDED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'REFUND_PENDING',
  `reason` text COLLATE utf8mb4_unicode_ci,
  `provider_transaction_id` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `refunds_reference_key` (`reference`),
  KEY `refunds_payment_id_status_idx` (`payment_id`,`status`),
  CONSTRAINT `refunds_payment_id_fkey` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `refunds`
--

LOCK TABLES `refunds` WRITE;
/*!40000 ALTER TABLE `refunds` DISABLE KEYS */;
/*!40000 ALTER TABLE `refunds` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reviews`
--

DROP TABLE IF EXISTS `reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `reviews` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_request_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `overall_rating` int NOT NULL,
  `professionalism_rating` int DEFAULT NULL,
  `quality_rating` int DEFAULT NULL,
  `punctuality_rating` int DEFAULT NULL,
  `review_text` varchar(2000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `reviews_service_request_id_key` (`service_request_id`),
  KEY `reviews_customer_id_created_at_idx` (`customer_id`,`created_at`),
  CONSTRAINT `reviews_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `reviews_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `reviews_overall_rating_check` CHECK ((`overall_rating` between 1 and 5)),
  CONSTRAINT `reviews_professionalism_rating_check` CHECK (((`professionalism_rating` is null) or (`professionalism_rating` between 1 and 5))),
  CONSTRAINT `reviews_punctuality_rating_check` CHECK (((`punctuality_rating` is null) or (`punctuality_rating` between 1 and 5))),
  CONSTRAINT `reviews_quality_rating_check` CHECK (((`quality_rating` is null) or (`quality_rating` between 1 and 5)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reviews`
--

LOCK TABLES `reviews` WRITE;
/*!40000 ALTER TABLE `reviews` DISABLE KEYS */;
/*!40000 ALTER TABLE `reviews` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `role_permissions`
--

DROP TABLE IF EXISTS `role_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `role_permissions` (
  `role_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `permission_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`role_id`,`permission_id`),
  KEY `role_permissions_permission_id_idx` (`permission_id`),
  CONSTRAINT `role_permissions_permission_id_fkey` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `role_permissions_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `role_permissions`
--

LOCK TABLES `role_permissions` WRITE;
/*!40000 ALTER TABLE `role_permissions` DISABLE KEYS */;
INSERT INTO `role_permissions` VALUES ('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdtn00072qz1imjtf584','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdtp00082qz1ad7jddsa','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdtq00092qz1cj8ah9z4','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdtr000a2qz1zaorwov1','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdtr000b2qz1t9h6c9d2','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdtr000c2qz17p0ow8wg','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdts000d2qz11g5j3dke','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdts000e2qz1nv5fcauo','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdts000f2qz130n5qkl5','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdts000g2qz1i12lztlm','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdts000h2qz1duqjnqa0','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdts000i2qz1rilb9pa4','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdts000j2qz1jv0seldm','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdts000k2qz19lpcyti0','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdts000l2qz1fo5ydcko','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdtt000m2qz1211rf9g3','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdtt000n2qz16pqke2uj','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdtt000o2qz1egd4wuzr','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdtt000p2qz1ria9cws3','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdtt000q2qz1mprtbx1f','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdtt000r2qz1ywhwfncd','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdtt000s2qz15znpkens','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdtt000t2qz1xzyvtk0z','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdtu000u2qz1tnl4c7zi','2026-08-18 06:17:33.010'),('cmsy9tdtc00002qz1kx0tci4j','cmsy9tdtu000v2qz1behpyx1b','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdtn00072qz1imjtf584','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdtp00082qz1ad7jddsa','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdtq00092qz1cj8ah9z4','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdtr000a2qz1zaorwov1','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdtr000b2qz1t9h6c9d2','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdtr000c2qz17p0ow8wg','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdts000d2qz11g5j3dke','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdts000e2qz1nv5fcauo','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdts000f2qz130n5qkl5','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdts000g2qz1i12lztlm','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdts000h2qz1duqjnqa0','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdts000i2qz1rilb9pa4','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdts000j2qz1jv0seldm','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdts000k2qz19lpcyti0','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdts000l2qz1fo5ydcko','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdtt000m2qz1211rf9g3','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdtt000n2qz16pqke2uj','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdtt000o2qz1egd4wuzr','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdtt000p2qz1ria9cws3','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdtt000q2qz1mprtbx1f','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdtt000r2qz1ywhwfncd','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdtt000s2qz15znpkens','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdtt000t2qz1xzyvtk0z','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdtu000u2qz1tnl4c7zi','2026-08-18 06:17:33.010'),('cmsy9tdti00012qz1suzhxtjc','cmsy9tdtu000v2qz1behpyx1b','2026-08-18 06:17:33.010'),('cmsy9tdti00022qz1161bnwc4','cmsy9tdtn00072qz1imjtf584','2026-08-18 06:17:33.010'),('cmsy9tdti00022qz1161bnwc4','cmsy9tdtr000b2qz1t9h6c9d2','2026-08-18 06:17:33.010'),('cmsy9tdti00022qz1161bnwc4','cmsy9tdts000d2qz11g5j3dke','2026-08-18 06:17:33.010'),('cmsy9tdti00022qz1161bnwc4','cmsy9tdts000g2qz1i12lztlm','2026-08-18 06:17:33.010'),('cmsy9tdti00022qz1161bnwc4','cmsy9tdts000h2qz1duqjnqa0','2026-08-18 06:17:33.010'),('cmsy9tdti00022qz1161bnwc4','cmsy9tdts000i2qz1rilb9pa4','2026-08-18 06:17:33.010'),('cmsy9tdti00022qz1161bnwc4','cmsy9tdts000j2qz1jv0seldm','2026-08-18 06:17:33.010'),('cmsy9tdti00022qz1161bnwc4','cmsy9tdts000k2qz19lpcyti0','2026-08-18 06:17:33.010'),('cmsy9tdti00022qz1161bnwc4','cmsy9tdts000l2qz1fo5ydcko','2026-08-18 06:17:33.010'),('cmsy9tdti00022qz1161bnwc4','cmsy9tdtt000m2qz1211rf9g3','2026-08-18 06:17:33.010'),('cmsy9tdti00022qz1161bnwc4','cmsy9tdtt000n2qz16pqke2uj','2026-08-18 06:17:33.010'),('cmsy9tdti00022qz1161bnwc4','cmsy9tdtt000o2qz1egd4wuzr','2026-08-18 06:17:33.010'),('cmsy9tdti00022qz1161bnwc4','cmsy9tdtt000p2qz1ria9cws3','2026-08-18 06:17:33.010'),('cmsy9tdti00022qz1161bnwc4','cmsy9tdtt000t2qz1xzyvtk0z','2026-08-18 06:17:33.010'),('cmsy9tdti00022qz1161bnwc4','cmsy9tdtu000v2qz1behpyx1b','2026-08-18 06:17:33.010'),('cmsy9tdtj00032qz13nzqdr88','cmsy9tdtn00072qz1imjtf584','2026-08-18 06:17:33.010'),('cmsy9tdtj00032qz13nzqdr88','cmsy9tdtp00082qz1ad7jddsa','2026-08-18 06:17:33.010'),('cmsy9tdtj00032qz13nzqdr88','cmsy9tdtr000b2qz1t9h6c9d2','2026-08-18 06:17:33.010'),('cmsy9tdtj00032qz13nzqdr88','cmsy9tdts000e2qz1nv5fcauo','2026-08-18 06:17:33.010'),('cmsy9tdtj00032qz13nzqdr88','cmsy9tdts000f2qz130n5qkl5','2026-08-18 06:17:33.010'),('cmsy9tdtj00032qz13nzqdr88','cmsy9tdtt000m2qz1211rf9g3','2026-08-18 06:17:33.010'),('cmsy9tdtj00032qz13nzqdr88','cmsy9tdtt000n2qz16pqke2uj','2026-08-18 06:17:33.010'),('cmsy9tdtj00032qz13nzqdr88','cmsy9tdtt000o2qz1egd4wuzr','2026-08-18 06:17:33.010'),('cmsy9tdtj00032qz13nzqdr88','cmsy9tdtt000r2qz1ywhwfncd','2026-08-18 06:17:33.010');
/*!40000 ALTER TABLE `role_permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` enum('SUPER_ADMIN','ADMIN','MANAGER','ACCOUNTS','EMPLOYEE','SERVICE_PROFESSIONAL','CONTRACTOR') COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `roles_name_key` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES ('cmsy9tdtc00002qz1kx0tci4j','SUPER_ADMIN','Full platform administration',1,'2026-08-18 06:17:32.976','2026-08-18 06:17:32.976'),('cmsy9tdti00012qz1suzhxtjc','ADMIN','Catalogue, workforce, customer and operational administration',1,'2026-08-18 06:17:32.982','2026-08-18 06:17:32.982'),('cmsy9tdti00022qz1161bnwc4','MANAGER','Operational management, quotations and assignments',1,'2026-08-18 06:17:32.983','2026-08-18 06:17:32.983'),('cmsy9tdtj00032qz13nzqdr88','ACCOUNTS','Payments, invoices, refunds and reconciliation',1,'2026-08-18 06:17:32.984','2026-08-18 06:17:32.984'),('cmsy9tdtk00042qz105ymjupz','EMPLOYEE','In-house service professional access',1,'2026-08-18 06:17:32.984','2026-08-18 06:17:32.984'),('cmsy9tdtk00052qz160rwnife','SERVICE_PROFESSIONAL','Service professional job access',1,'2026-08-18 06:17:32.985','2026-08-18 06:17:32.985'),('cmsy9tdtl00062qz13tgtwowp','CONTRACTOR','Third-party contractor job access',1,'2026-08-18 06:17:32.985','2026-08-18 06:17:32.985');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_addons`
--

DROP TABLE IF EXISTS `service_addons`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_addons` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `price_paise` int NOT NULL,
  `tax_rate_bps` int NOT NULL DEFAULT '1800',
  `image_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `estimated_additional_duration_minutes` int NOT NULL DEFAULT '0',
  `maximum_quantity` int DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `sort_order` int NOT NULL DEFAULT '0',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `service_addons_service_id_active_sort_order_idx` (`service_id`,`active`,`sort_order`),
  CONSTRAINT `service_addons_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_addons`
--

LOCK TABLES `service_addons` WRITE;
/*!40000 ALTER TABLE `service_addons` DISABLE KEYS */;
INSERT INTO `service_addons` VALUES ('cmsy9tdvi006o2qz1vzhy90nt','cmsy9tdv400442qz1ae52gykq','Kitchen Deep Clean',NULL,79900,1800,NULL,0,1,1,0,'2026-08-18 06:17:33.054','2026-08-18 06:17:33.054');
/*!40000 ALTER TABLE `service_addons` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_custom_field_options`
--

DROP TABLE IF EXISTS `service_custom_field_options`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_custom_field_options` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `field_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `label` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `value` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `sort_order` int NOT NULL DEFAULT '0',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `service_custom_field_options_field_id_value_key` (`field_id`,`value`),
  CONSTRAINT `service_custom_field_options_field_id_fkey` FOREIGN KEY (`field_id`) REFERENCES `service_custom_fields` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_custom_field_options`
--

LOCK TABLES `service_custom_field_options` WRITE;
/*!40000 ALTER TABLE `service_custom_field_options` DISABLE KEYS */;
/*!40000 ALTER TABLE `service_custom_field_options` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_custom_fields`
--

DROP TABLE IF EXISTS `service_custom_fields`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_custom_fields` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `label` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `field_key` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `field_type` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `placeholder` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `help_text` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `required` tinyint(1) NOT NULL DEFAULT '0',
  `validation` json DEFAULT NULL,
  `sort_order` int NOT NULL DEFAULT '0',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `service_custom_fields_service_id_field_key_key` (`service_id`,`field_key`),
  KEY `service_custom_fields_service_id_active_sort_order_idx` (`service_id`,`active`,`sort_order`),
  CONSTRAINT `service_custom_fields_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_custom_fields`
--

LOCK TABLES `service_custom_fields` WRITE;
/*!40000 ALTER TABLE `service_custom_fields` DISABLE KEYS */;
INSERT INTO `service_custom_fields` VALUES ('cmsy9tdvj006q2qz1gumt7zgg','cmsy9tdvc005w2qz1alx78s03','What needs repair?','repair_description','TEXTAREA',NULL,NULL,1,NULL,1,1,'2026-08-18 06:17:33.055','2026-08-18 06:17:33.055'),('cmsy9tdvk006s2qz1v0ccdqjg','cmsy9tdvc005w2qz1alx78s03','Approximate dimensions','dimensions','DIMENSIONS',NULL,NULL,0,NULL,2,1,'2026-08-18 06:17:33.056','2026-08-18 06:17:33.056'),('cmsy9tdvk006u2qz1r2j1lgu2','cmsy9tdvc005w2qz1alx78s03','Damage photographs','damage_photos','MULTIPLE_IMAGE_UPLOAD',NULL,NULL,1,NULL,3,1,'2026-08-18 06:17:33.057','2026-08-18 06:17:33.057');
/*!40000 ALTER TABLE `service_custom_fields` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_notes`
--

DROP TABLE IF EXISTS `service_notes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_notes` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_request_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `actor_type` enum('CUSTOMER','SYSTEM_USER') COLLATE utf8mb4_unicode_ci NOT NULL,
  `actor_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `note` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `visible_to_customer` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `service_notes_service_request_id_created_at_idx` (`service_request_id`,`created_at`),
  CONSTRAINT `service_notes_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_notes`
--

LOCK TABLES `service_notes` WRITE;
/*!40000 ALTER TABLE `service_notes` DISABLE KEYS */;
/*!40000 ALTER TABLE `service_notes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_photos`
--

DROP TABLE IF EXISTS `service_photos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_photos` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_request_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `uploader_type` enum('CUSTOMER','SYSTEM_USER') COLLATE utf8mb4_unicode_ci NOT NULL,
  `uploader_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `photo_type` enum('BEFORE','AFTER','DURING','ISSUE','OTHER') COLLATE utf8mb4_unicode_ci NOT NULL,
  `storage_key` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `caption` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `latitude` decimal(10,7) DEFAULT NULL,
  `longitude` decimal(10,7) DEFAULT NULL,
  `captured_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `service_photos_service_request_id_photo_type_created_at_idx` (`service_request_id`,`photo_type`,`created_at`),
  CONSTRAINT `service_photos_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_photos`
--

LOCK TABLES `service_photos` WRITE;
/*!40000 ALTER TABLE `service_photos` DISABLE KEYS */;
/*!40000 ALTER TABLE `service_photos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_request_addons`
--

DROP TABLE IF EXISTS `service_request_addons`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_request_addons` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_request_item_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `addon_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quantity` int NOT NULL,
  `unit_price_paise` int NOT NULL,
  `tax_rate_bps` int NOT NULL,
  `line_subtotal_paise` int NOT NULL,
  `line_tax_paise` int NOT NULL,
  `line_total_paise` int NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `service_request_addons_service_request_item_id_idx` (`service_request_item_id`),
  CONSTRAINT `service_request_addons_service_request_item_id_fkey` FOREIGN KEY (`service_request_item_id`) REFERENCES `service_request_items` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_request_addons`
--

LOCK TABLES `service_request_addons` WRITE;
/*!40000 ALTER TABLE `service_request_addons` DISABLE KEYS */;
/*!40000 ALTER TABLE `service_request_addons` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_request_assignments`
--

DROP TABLE IF EXISTS `service_request_assignments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_request_assignments` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_request_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `employee_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('ACTIVE','REASSIGNED','COMPLETED','CANCELLED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `assigned_by_user_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reason` text COLLATE utf8mb4_unicode_ci,
  `acknowledged_at` datetime(3) DEFAULT NULL,
  `ended_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `service_request_assignments_service_request_id_status_idx` (`service_request_id`,`status`),
  KEY `service_request_assignments_employee_id_status_created_at_idx` (`employee_id`,`status`,`created_at`),
  CONSTRAINT `service_request_assignments_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `service_request_assignments_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_request_assignments`
--

LOCK TABLES `service_request_assignments` WRITE;
/*!40000 ALTER TABLE `service_request_assignments` DISABLE KEYS */;
INSERT INTO `service_request_assignments` VALUES ('cmsy9tdwr008q2qz18e49aqja','cmsy9tdwn008k2qz1dkev48ee','cmsy9tduu001x2qz14m341lvo','ACTIVE','cmsy9tduc000w2qz192gehf9q','Seeded skill and pincode match','2026-08-18 04:45:00.000',NULL,'2026-08-18 06:17:33.099','2026-08-18 06:17:33.099'),('cmsy9tdwv00922qz1w7lft5pd','cmsy9tdwt008w2qz15ucy4atj','cmsy9tduw001z2qz14l6nvbf1','ACTIVE','cmsy9tduc000w2qz192gehf9q','Seeded skill and pincode match','2026-08-18 06:45:00.000',NULL,'2026-08-18 06:17:33.103','2026-08-18 06:17:33.103'),('cmsy9tdwz009e2qz1w8hgb8mh','cmsy9tdwx00982qz11j3pzm3r','cmsy9tduu001x2qz14m341lvo','ACTIVE','cmsy9tduc000w2qz192gehf9q','Seeded skill and pincode match','2026-08-18 08:45:00.000',NULL,'2026-08-18 06:17:33.108','2026-08-18 06:17:33.108'),('cmsy9tdx3009q2qz1q6w1pplt','cmsy9tdx1009k2qz1zo78u1o1','cmsy9tduw001z2qz14l6nvbf1','COMPLETED','cmsy9tduc000w2qz192gehf9q','Seeded skill and pincode match','2026-08-18 10:45:00.000','2026-08-18 15:30:00.000','2026-08-18 06:17:33.112','2026-08-18 06:17:33.112');
/*!40000 ALTER TABLE `service_request_assignments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_request_items`
--

DROP TABLE IF EXISTS `service_request_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_request_items` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_request_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `catalogue_service_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `service_name` varchar(140) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `variant_name` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `quantity` int NOT NULL,
  `unit_price_paise` int NOT NULL,
  `tax_rate_bps` int NOT NULL,
  `line_subtotal_paise` int NOT NULL,
  `line_tax_paise` int NOT NULL,
  `line_total_paise` int NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `service_request_items_service_request_id_idx` (`service_request_id`),
  CONSTRAINT `service_request_items_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_request_items`
--

LOCK TABLES `service_request_items` WRITE;
/*!40000 ALTER TABLE `service_request_items` DISABLE KEYS */;
INSERT INTO `service_request_items` VALUES ('cmsy9tdwj008c2qz17k691msg','cmsy9tdwh008a2qz1c90f1dil','cmsy9tdv9005g2qz1wecu1v92','Appliance Diagnosis Visit','AP-DIAGNOSIS',NULL,1,34900,1800,34900,6282,41182,'2026-08-18 06:17:33.091','2026-08-18 06:17:33.091'),('cmsy9tdwp008m2qz1hl1dkfpy','cmsy9tdwn008k2qz1dkev48ee','cmsy9tdv400442qz1ae52gykq','Full Home Cleaning','HC-FULL',NULL,1,249900,1800,249900,44982,294882,'2026-08-18 06:17:33.097','2026-08-18 06:17:33.097'),('cmsy9tdwu008y2qz1udhleost','cmsy9tdwt008w2qz15ucy4atj','cmsy9tdv700502qz1qkggkyfz','Plumber Visit','PL-VISIT',NULL,1,29900,1800,29900,5382,35282,'2026-08-18 06:17:33.102','2026-08-18 06:17:33.102'),('cmsy9tdwy009a2qz1yhr33kvh','cmsy9tdwx00982qz11j3pzm3r','cmsy9tdv6004k2qz1a7ue7kr8','Electrician Visit','EL-VISIT',NULL,1,29900,1800,29900,5382,35282,'2026-08-18 06:17:33.106','2026-08-18 06:17:33.106'),('cmsy9tdx2009m2qz1wcakgth1','cmsy9tdx1009k2qz1zo78u1o1','cmsy9tdv400442qz1ae52gykq','Full Home Cleaning','HC-FULL',NULL,1,349900,1800,349900,62982,412882,'2026-08-18 06:17:33.111','2026-08-18 06:17:33.111'),('cmsy9tdx8009y2qz1msa4mh37','cmsy9tdx7009w2qz1kvuhioa9','cmsy9tdv9005g2qz1wecu1v92','Appliance Diagnosis Visit','AP-DIAGNOSIS',NULL,1,39900,1800,39900,7182,47082,'2026-08-18 06:17:33.116','2026-08-18 06:17:33.116');
/*!40000 ALTER TABLE `service_request_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_request_status_history`
--

DROP TABLE IF EXISTS `service_request_status_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_request_status_history` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_request_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `from_status` enum('CREATED','PAYMENT_PENDING','CONFIRMED','AWAITING_ASSIGNMENT','ASSIGNED','EMPLOYEE_ACKNOWLEDGED','VISIT_SCHEDULED','EN_ROUTE','ARRIVED','SERVICE_STARTED','WORK_IN_PROGRESS','ADDITIONAL_WORK_APPROVAL_PENDING','SERVICE_COMPLETED_BY_EMPLOYEE','CUSTOMER_CONFIRMATION_PENDING','COMPLETED','CANCELLED','REFUND_PENDING','REFUNDED','ON_HOLD') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `to_status` enum('CREATED','PAYMENT_PENDING','CONFIRMED','AWAITING_ASSIGNMENT','ASSIGNED','EMPLOYEE_ACKNOWLEDGED','VISIT_SCHEDULED','EN_ROUTE','ARRIVED','SERVICE_STARTED','WORK_IN_PROGRESS','ADDITIONAL_WORK_APPROVAL_PENDING','SERVICE_COMPLETED_BY_EMPLOYEE','CUSTOMER_CONFIRMATION_PENDING','COMPLETED','CANCELLED','REFUND_PENDING','REFUNDED','ON_HOLD') COLLATE utf8mb4_unicode_ci NOT NULL,
  `actor_type` enum('CUSTOMER','SYSTEM_USER') COLLATE utf8mb4_unicode_ci NOT NULL,
  `actor_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reason` text COLLATE utf8mb4_unicode_ci,
  `metadata` json DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `service_request_status_history_service_request_id_created_at_idx` (`service_request_id`,`created_at`),
  CONSTRAINT `service_request_status_history_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_request_status_history`
--

LOCK TABLES `service_request_status_history` WRITE;
/*!40000 ALTER TABLE `service_request_status_history` DISABLE KEYS */;
INSERT INTO `service_request_status_history` VALUES ('cmsy9tdwk008e2qz1otpl5uc1','cmsy9tdwh008a2qz1c90f1dil',NULL,'AWAITING_ASSIGNMENT','SYSTEM_USER','cmsy9tduc000w2qz192gehf9q','Seeded operational workflow',NULL,'2026-08-18 03:00:00.000'),('cmsy9tdwq008o2qz1gzamtrg7','cmsy9tdwn008k2qz1dkev48ee',NULL,'ASSIGNED','SYSTEM_USER','cmsy9tduc000w2qz192gehf9q','Seeded operational workflow',NULL,'2026-08-18 05:00:00.000'),('cmsy9tdwu00902qz1y1456bz9','cmsy9tdwt008w2qz15ucy4atj',NULL,'EN_ROUTE','SYSTEM_USER','cmsy9tduc000w2qz192gehf9q','Seeded operational workflow',NULL,'2026-08-18 06:17:33.088'),('cmsy9tdwz009c2qz12btb9nnm','cmsy9tdwx00982qz11j3pzm3r',NULL,'WORK_IN_PROGRESS','SYSTEM_USER','cmsy9tduc000w2qz192gehf9q','Seeded operational workflow',NULL,'2026-08-18 06:17:33.088'),('cmsy9tdx3009o2qz1d4yeftih','cmsy9tdx1009k2qz1zo78u1o1',NULL,'COMPLETED','SYSTEM_USER','cmsy9tduc000w2qz192gehf9q','Seeded operational workflow',NULL,'2026-08-18 06:17:33.088'),('cmsy9tdx900a02qz1759lajcm','cmsy9tdx7009w2qz1kvuhioa9',NULL,'PAYMENT_PENDING','SYSTEM_USER','cmsy9tduc000w2qz192gehf9q','Seeded operational workflow',NULL,'2026-08-18 06:17:33.088');
/*!40000 ALTER TABLE `service_request_status_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_requests`
--

DROP TABLE IF EXISTS `service_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_requests` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reference` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `idempotency_key` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `customer_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `pincode_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quote_request_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `quotation_id` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `source` enum('CART','QUOTATION','ADMIN') COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('CREATED','PAYMENT_PENDING','CONFIRMED','AWAITING_ASSIGNMENT','ASSIGNED','EMPLOYEE_ACKNOWLEDGED','VISIT_SCHEDULED','EN_ROUTE','ARRIVED','SERVICE_STARTED','WORK_IN_PROGRESS','ADDITIONAL_WORK_APPROVAL_PENDING','SERVICE_COMPLETED_BY_EMPLOYEE','CUSTOMER_CONFIRMATION_PENDING','COMPLETED','CANCELLED','REFUND_PENDING','REFUNDED','ON_HOLD') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'CREATED',
  `address_snapshot` json NOT NULL,
  `scheduled_start` datetime(3) NOT NULL,
  `scheduled_end` datetime(3) NOT NULL,
  `timezone` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Asia/Kolkata',
  `subtotal_paise` int NOT NULL,
  `discount_paise` int NOT NULL DEFAULT '0',
  `tax_paise` int NOT NULL,
  `additional_work_paise` int NOT NULL DEFAULT '0',
  `grand_total_paise` int NOT NULL,
  `amount_paid_paise` int NOT NULL DEFAULT '0',
  `currency` char(3) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'INR',
  `cancellation_reason` text COLLATE utf8mb4_unicode_ci,
  `customer_closed_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `service_requests_reference_key` (`reference`),
  UNIQUE KEY `service_requests_idempotency_key_key` (`idempotency_key`),
  KEY `service_requests_customer_id_status_created_at_idx` (`customer_id`,`status`,`created_at`),
  KEY `service_requests_pincode_id_status_scheduled_start_idx` (`pincode_id`,`status`,`scheduled_start`),
  KEY `service_requests_status_scheduled_start_idx` (`status`,`scheduled_start`),
  KEY `service_requests_quote_request_id_fkey` (`quote_request_id`),
  KEY `service_requests_quotation_id_fkey` (`quotation_id`),
  CONSTRAINT `service_requests_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `service_requests_pincode_id_fkey` FOREIGN KEY (`pincode_id`) REFERENCES `pincodes` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `service_requests_quotation_id_fkey` FOREIGN KEY (`quotation_id`) REFERENCES `quotations` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `service_requests_quote_request_id_fkey` FOREIGN KEY (`quote_request_id`) REFERENCES `quote_requests` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_requests`
--

LOCK TABLES `service_requests` WRITE;
/*!40000 ALTER TABLE `service_requests` DISABLE KEYS */;
INSERT INTO `service_requests` VALUES ('cmsy9tdwh008a2qz1c90f1dil','WHYX-SR-SEED-001','seed:WHYX-SR-SEED-001','cmsy9tdw0007l2qz1ysreywic','cmsy9tduq001n2qz1ojv43f87',NULL,NULL,'ADMIN','AWAITING_ASSIGNMENT','{\"city\": \"Mysuru\", \"label\": \"Home\", \"state\": \"Karnataka\", \"mobile\": \"9000000011\", \"pincode\": \"570017\", \"locality\": \"Vijayanagar\", \"houseBuilding\": \"18, Temple Road\", \"recipientName\": \"Asha Rao\"}','2026-08-18 03:30:00.000','2026-08-18 04:45:00.000','Asia/Kolkata',34900,0,6282,0,41182,41182,'INR',NULL,NULL,'2026-08-18 01:30:00.000','2026-08-18 06:17:33.089'),('cmsy9tdwn008k2qz1dkev48ee','WHYX-SR-SEED-002','seed:WHYX-SR-SEED-002','cmsy9tdw1007o2qz1pbg564hz','cmsy9tduq001l2qz1ze9t6mz1',NULL,NULL,'ADMIN','ASSIGNED','{\"city\": \"Mysuru\", \"label\": \"Apartment\", \"state\": \"Karnataka\", \"mobile\": \"9000000012\", \"pincode\": \"570016\", \"locality\": \"Hebbal\", \"houseBuilding\": \"B-304, Lakeview Residency\", \"recipientName\": \"Meera Hegde\"}','2026-08-18 05:30:00.000','2026-08-18 09:30:00.000','Asia/Kolkata',249900,0,44982,0,294882,294882,'INR',NULL,NULL,'2026-08-18 03:30:00.000','2026-08-18 06:17:33.095'),('cmsy9tdwt008w2qz15ucy4atj','WHYX-SR-SEED-003','seed:WHYX-SR-SEED-003','cmsy9tdw3007r2qz1i7edzlv5','cmsy9tdul00152qz1nvfnvtqs',NULL,NULL,'ADMIN','EN_ROUTE','{\"city\": \"Mysuru\", \"label\": \"Home\", \"state\": \"Karnataka\", \"mobile\": \"9000000013\", \"pincode\": \"570001\", \"locality\": \"Mysuru Central\", \"houseBuilding\": \"7, Market Cross\", \"recipientName\": \"Rohan Prasad\"}','2026-08-18 07:30:00.000','2026-08-18 08:30:00.000','Asia/Kolkata',29900,0,5382,0,35282,35282,'INR',NULL,NULL,'2026-08-18 05:30:00.000','2026-08-18 06:17:33.101'),('cmsy9tdwx00982qz11j3pzm3r','WHYX-SR-SEED-004','seed:WHYX-SR-SEED-004','cmsy9tdui00102qz1q2zxzs1t','cmsy9tduq001j2qz10oyvw4n2',NULL,NULL,'ADMIN','WORK_IN_PROGRESS','{\"city\": \"Mysuru\", \"label\": \"Home\", \"state\": \"Karnataka\", \"mobile\": \"9000000001\", \"pincode\": \"570012\", \"locality\": \"Kuvempunagar\", \"houseBuilding\": \"42, 2nd Main\", \"recipientName\": \"Development Customer\"}','2026-08-18 09:30:00.000','2026-08-18 10:30:00.000','Asia/Kolkata',29900,0,5382,0,35282,35282,'INR',NULL,NULL,'2026-08-18 06:07:33.088','2026-08-18 06:17:33.105'),('cmsy9tdx1009k2qz1zo78u1o1','WHYX-SR-SEED-005','seed:WHYX-SR-SEED-005','cmsy9tdw1007o2qz1pbg564hz','cmsy9tduq001l2qz1ze9t6mz1',NULL,NULL,'ADMIN','COMPLETED','{\"city\": \"Mysuru\", \"label\": \"Apartment\", \"state\": \"Karnataka\", \"mobile\": \"9000000012\", \"pincode\": \"570016\", \"locality\": \"Hebbal\", \"houseBuilding\": \"B-304, Lakeview Residency\", \"recipientName\": \"Meera Hegde\"}','2026-08-18 11:30:00.000','2026-08-18 15:30:00.000','Asia/Kolkata',349900,0,62982,0,412882,412882,'INR',NULL,NULL,'2026-08-18 06:07:33.088','2026-08-18 06:17:33.110'),('cmsy9tdx7009w2qz1kvuhioa9','WHYX-SR-SEED-006','seed:WHYX-SR-SEED-006','cmsy9tdw3007r2qz1i7edzlv5','cmsy9tdul00152qz1nvfnvtqs',NULL,NULL,'ADMIN','PAYMENT_PENDING','{\"city\": \"Mysuru\", \"label\": \"Home\", \"state\": \"Karnataka\", \"mobile\": \"9000000013\", \"pincode\": \"570001\", \"locality\": \"Mysuru Central\", \"houseBuilding\": \"7, Market Cross\", \"recipientName\": \"Rohan Prasad\"}','2026-08-18 13:30:00.000','2026-08-18 14:45:00.000','Asia/Kolkata',39900,0,7182,0,47082,0,'INR',NULL,NULL,'2026-08-18 06:07:33.088','2026-08-18 06:17:33.115');
/*!40000 ALTER TABLE `service_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_serviceability`
--

DROP TABLE IF EXISTS `service_serviceability`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_serviceability` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `pincode_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `service_serviceability_service_id_pincode_id_key` (`service_id`,`pincode_id`),
  KEY `service_serviceability_pincode_id_active_idx` (`pincode_id`,`active`),
  CONSTRAINT `service_serviceability_pincode_id_fkey` FOREIGN KEY (`pincode_id`) REFERENCES `pincodes` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `service_serviceability_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_serviceability`
--

LOCK TABLES `service_serviceability` WRITE;
/*!40000 ALTER TABLE `service_serviceability` DISABLE KEYS */;
INSERT INTO `service_serviceability` VALUES ('cmsy9tdv500452qz1pfti2mn7','cmsy9tdv400442qz1ae52gykq','cmsy9tdul00152qz1nvfnvtqs',1,'2026-08-18 06:17:33.042','2026-08-18 06:17:33.042'),('cmsy9tdv500462qz1a5b1qxs8','cmsy9tdv400442qz1ae52gykq','cmsy9tdum00172qz1jaei28wd',1,'2026-08-18 06:17:33.042','2026-08-18 06:17:33.042'),('cmsy9tdv500472qz1vn3m72s5','cmsy9tdv400442qz1ae52gykq','cmsy9tdun00192qz1i3ny9igv',1,'2026-08-18 06:17:33.042','2026-08-18 06:17:33.042'),('cmsy9tdv500482qz1rhpj7px2','cmsy9tdv400442qz1ae52gykq','cmsy9tduo001b2qz1ptmolp1i',1,'2026-08-18 06:17:33.042','2026-08-18 06:17:33.042'),('cmsy9tdv500492qz1yebrcz6i','cmsy9tdv400442qz1ae52gykq','cmsy9tduo001d2qz1kb51evht',1,'2026-08-18 06:17:33.042','2026-08-18 06:17:33.042'),('cmsy9tdv5004a2qz1zi8flgcp','cmsy9tdv400442qz1ae52gykq','cmsy9tdup001f2qz1dwalapza',1,'2026-08-18 06:17:33.042','2026-08-18 06:17:33.042'),('cmsy9tdv5004b2qz1e79jnnr0','cmsy9tdv400442qz1ae52gykq','cmsy9tdup001h2qz1vvffy621',1,'2026-08-18 06:17:33.042','2026-08-18 06:17:33.042'),('cmsy9tdv5004c2qz1iyjaod8q','cmsy9tdv400442qz1ae52gykq','cmsy9tduq001j2qz10oyvw4n2',1,'2026-08-18 06:17:33.042','2026-08-18 06:17:33.042'),('cmsy9tdv5004d2qz1nkzm4a65','cmsy9tdv400442qz1ae52gykq','cmsy9tduq001l2qz1ze9t6mz1',1,'2026-08-18 06:17:33.042','2026-08-18 06:17:33.042'),('cmsy9tdv5004e2qz1amtqjpev','cmsy9tdv400442qz1ae52gykq','cmsy9tduq001n2qz1ojv43f87',1,'2026-08-18 06:17:33.042','2026-08-18 06:17:33.042'),('cmsy9tdv5004f2qz1zio0q6qe','cmsy9tdv400442qz1ae52gykq','cmsy9tdur001p2qz15lsio0x4',1,'2026-08-18 06:17:33.042','2026-08-18 06:17:33.042'),('cmsy9tdv5004g2qz1xdnl4sow','cmsy9tdv400442qz1ae52gykq','cmsy9tdus001r2qz1ajftn0vm',1,'2026-08-18 06:17:33.042','2026-08-18 06:17:33.042'),('cmsy9tdv5004h2qz1ewspqxkh','cmsy9tdv400442qz1ae52gykq','cmsy9tdus001t2qz169569kol',1,'2026-08-18 06:17:33.042','2026-08-18 06:17:33.042'),('cmsy9tdv5004i2qz1zoc4xrpv','cmsy9tdv400442qz1ae52gykq','cmsy9tduu001v2qz1b0pqodk3',1,'2026-08-18 06:17:33.042','2026-08-18 06:17:33.042'),('cmsy9tdv7004l2qz1j6n02bjb','cmsy9tdv6004k2qz1a7ue7kr8','cmsy9tdul00152qz1nvfnvtqs',1,'2026-08-18 06:17:33.043','2026-08-18 06:17:33.043'),('cmsy9tdv7004m2qz1wgzzhf3z','cmsy9tdv6004k2qz1a7ue7kr8','cmsy9tdum00172qz1jaei28wd',1,'2026-08-18 06:17:33.043','2026-08-18 06:17:33.043'),('cmsy9tdv7004n2qz1m9mjierh','cmsy9tdv6004k2qz1a7ue7kr8','cmsy9tdun00192qz1i3ny9igv',1,'2026-08-18 06:17:33.043','2026-08-18 06:17:33.043'),('cmsy9tdv7004o2qz1vqgoyj8a','cmsy9tdv6004k2qz1a7ue7kr8','cmsy9tduo001b2qz1ptmolp1i',1,'2026-08-18 06:17:33.043','2026-08-18 06:17:33.043'),('cmsy9tdv7004p2qz1lg7qxztb','cmsy9tdv6004k2qz1a7ue7kr8','cmsy9tduo001d2qz1kb51evht',1,'2026-08-18 06:17:33.043','2026-08-18 06:17:33.043'),('cmsy9tdv7004q2qz1zqwembd0','cmsy9tdv6004k2qz1a7ue7kr8','cmsy9tdup001f2qz1dwalapza',1,'2026-08-18 06:17:33.043','2026-08-18 06:17:33.043'),('cmsy9tdv7004r2qz1650dx6wf','cmsy9tdv6004k2qz1a7ue7kr8','cmsy9tdup001h2qz1vvffy621',1,'2026-08-18 06:17:33.043','2026-08-18 06:17:33.043'),('cmsy9tdv7004s2qz10iyla24i','cmsy9tdv6004k2qz1a7ue7kr8','cmsy9tduq001j2qz10oyvw4n2',1,'2026-08-18 06:17:33.043','2026-08-18 06:17:33.043'),('cmsy9tdv7004t2qz12dcrvu79','cmsy9tdv6004k2qz1a7ue7kr8','cmsy9tduq001l2qz1ze9t6mz1',1,'2026-08-18 06:17:33.043','2026-08-18 06:17:33.043'),('cmsy9tdv7004u2qz171v9w62v','cmsy9tdv6004k2qz1a7ue7kr8','cmsy9tduq001n2qz1ojv43f87',1,'2026-08-18 06:17:33.043','2026-08-18 06:17:33.043'),('cmsy9tdv7004v2qz1s8xx97b9','cmsy9tdv6004k2qz1a7ue7kr8','cmsy9tdur001p2qz15lsio0x4',1,'2026-08-18 06:17:33.043','2026-08-18 06:17:33.043'),('cmsy9tdv7004w2qz159jxjyo4','cmsy9tdv6004k2qz1a7ue7kr8','cmsy9tdus001r2qz1ajftn0vm',1,'2026-08-18 06:17:33.043','2026-08-18 06:17:33.043'),('cmsy9tdv7004x2qz1s1qd4bll','cmsy9tdv6004k2qz1a7ue7kr8','cmsy9tdus001t2qz169569kol',1,'2026-08-18 06:17:33.043','2026-08-18 06:17:33.043'),('cmsy9tdv7004y2qz1kf2bkh5r','cmsy9tdv6004k2qz1a7ue7kr8','cmsy9tduu001v2qz1b0pqodk3',1,'2026-08-18 06:17:33.043','2026-08-18 06:17:33.043'),('cmsy9tdv800512qz1967rdt6p','cmsy9tdv700502qz1qkggkyfz','cmsy9tdul00152qz1nvfnvtqs',1,'2026-08-18 06:17:33.045','2026-08-18 06:17:33.045'),('cmsy9tdv800522qz1h39ll2qb','cmsy9tdv700502qz1qkggkyfz','cmsy9tdum00172qz1jaei28wd',1,'2026-08-18 06:17:33.045','2026-08-18 06:17:33.045'),('cmsy9tdv800532qz1t1eb5cpk','cmsy9tdv700502qz1qkggkyfz','cmsy9tdun00192qz1i3ny9igv',1,'2026-08-18 06:17:33.045','2026-08-18 06:17:33.045'),('cmsy9tdv800542qz1n64oyhpn','cmsy9tdv700502qz1qkggkyfz','cmsy9tduo001b2qz1ptmolp1i',1,'2026-08-18 06:17:33.045','2026-08-18 06:17:33.045'),('cmsy9tdv800552qz1xlbb0lat','cmsy9tdv700502qz1qkggkyfz','cmsy9tduo001d2qz1kb51evht',1,'2026-08-18 06:17:33.045','2026-08-18 06:17:33.045'),('cmsy9tdv800562qz1lw3u4vch','cmsy9tdv700502qz1qkggkyfz','cmsy9tdup001f2qz1dwalapza',1,'2026-08-18 06:17:33.045','2026-08-18 06:17:33.045'),('cmsy9tdv800572qz1u0nt89mv','cmsy9tdv700502qz1qkggkyfz','cmsy9tdup001h2qz1vvffy621',1,'2026-08-18 06:17:33.045','2026-08-18 06:17:33.045'),('cmsy9tdv800582qz1gugygvg6','cmsy9tdv700502qz1qkggkyfz','cmsy9tduq001j2qz10oyvw4n2',1,'2026-08-18 06:17:33.045','2026-08-18 06:17:33.045'),('cmsy9tdv800592qz1izxyf9oc','cmsy9tdv700502qz1qkggkyfz','cmsy9tduq001l2qz1ze9t6mz1',1,'2026-08-18 06:17:33.045','2026-08-18 06:17:33.045'),('cmsy9tdv8005a2qz1i6m2oht6','cmsy9tdv700502qz1qkggkyfz','cmsy9tduq001n2qz1ojv43f87',1,'2026-08-18 06:17:33.045','2026-08-18 06:17:33.045'),('cmsy9tdv8005b2qz1llqg4lzs','cmsy9tdv700502qz1qkggkyfz','cmsy9tdur001p2qz15lsio0x4',1,'2026-08-18 06:17:33.045','2026-08-18 06:17:33.045'),('cmsy9tdv8005c2qz1h1p1z46x','cmsy9tdv700502qz1qkggkyfz','cmsy9tdus001r2qz1ajftn0vm',1,'2026-08-18 06:17:33.045','2026-08-18 06:17:33.045'),('cmsy9tdv8005d2qz1ja2dpxgt','cmsy9tdv700502qz1qkggkyfz','cmsy9tdus001t2qz169569kol',1,'2026-08-18 06:17:33.045','2026-08-18 06:17:33.045'),('cmsy9tdv8005e2qz1kk0ft8p4','cmsy9tdv700502qz1qkggkyfz','cmsy9tduu001v2qz1b0pqodk3',1,'2026-08-18 06:17:33.045','2026-08-18 06:17:33.045'),('cmsy9tdvb005h2qz10acuason','cmsy9tdv9005g2qz1wecu1v92','cmsy9tdul00152qz1nvfnvtqs',1,'2026-08-18 06:17:33.047','2026-08-18 06:17:33.047'),('cmsy9tdvb005i2qz13ae2ousj','cmsy9tdv9005g2qz1wecu1v92','cmsy9tdum00172qz1jaei28wd',1,'2026-08-18 06:17:33.047','2026-08-18 06:17:33.047'),('cmsy9tdvb005j2qz1yt18ndsm','cmsy9tdv9005g2qz1wecu1v92','cmsy9tdun00192qz1i3ny9igv',1,'2026-08-18 06:17:33.047','2026-08-18 06:17:33.047'),('cmsy9tdvb005k2qz1t7irx51d','cmsy9tdv9005g2qz1wecu1v92','cmsy9tduo001b2qz1ptmolp1i',1,'2026-08-18 06:17:33.047','2026-08-18 06:17:33.047'),('cmsy9tdvb005l2qz1no50o5vk','cmsy9tdv9005g2qz1wecu1v92','cmsy9tduo001d2qz1kb51evht',1,'2026-08-18 06:17:33.047','2026-08-18 06:17:33.047'),('cmsy9tdvb005m2qz17kw5fhnn','cmsy9tdv9005g2qz1wecu1v92','cmsy9tdup001f2qz1dwalapza',1,'2026-08-18 06:17:33.047','2026-08-18 06:17:33.047'),('cmsy9tdvb005n2qz14wu1kjv4','cmsy9tdv9005g2qz1wecu1v92','cmsy9tdup001h2qz1vvffy621',1,'2026-08-18 06:17:33.047','2026-08-18 06:17:33.047'),('cmsy9tdvb005o2qz1m7dbzyg2','cmsy9tdv9005g2qz1wecu1v92','cmsy9tduq001j2qz10oyvw4n2',1,'2026-08-18 06:17:33.047','2026-08-18 06:17:33.047'),('cmsy9tdvb005p2qz1juxdbpii','cmsy9tdv9005g2qz1wecu1v92','cmsy9tduq001l2qz1ze9t6mz1',1,'2026-08-18 06:17:33.047','2026-08-18 06:17:33.047'),('cmsy9tdvb005q2qz123r5gt1o','cmsy9tdv9005g2qz1wecu1v92','cmsy9tduq001n2qz1ojv43f87',1,'2026-08-18 06:17:33.047','2026-08-18 06:17:33.047'),('cmsy9tdvb005r2qz1ymuqjgrc','cmsy9tdv9005g2qz1wecu1v92','cmsy9tdur001p2qz15lsio0x4',1,'2026-08-18 06:17:33.047','2026-08-18 06:17:33.047'),('cmsy9tdvb005s2qz12h8ypvcu','cmsy9tdv9005g2qz1wecu1v92','cmsy9tdus001r2qz1ajftn0vm',1,'2026-08-18 06:17:33.047','2026-08-18 06:17:33.047'),('cmsy9tdvb005t2qz1zweikddj','cmsy9tdv9005g2qz1wecu1v92','cmsy9tdus001t2qz169569kol',1,'2026-08-18 06:17:33.047','2026-08-18 06:17:33.047'),('cmsy9tdvb005u2qz175ggz9ze','cmsy9tdv9005g2qz1wecu1v92','cmsy9tduu001v2qz1b0pqodk3',1,'2026-08-18 06:17:33.047','2026-08-18 06:17:33.047'),('cmsy9tdvd005x2qz13or4p2vc','cmsy9tdvc005w2qz1alx78s03','cmsy9tdul00152qz1nvfnvtqs',1,'2026-08-18 06:17:33.049','2026-08-18 06:17:33.049'),('cmsy9tdvd005y2qz1d5r4ox60','cmsy9tdvc005w2qz1alx78s03','cmsy9tdum00172qz1jaei28wd',1,'2026-08-18 06:17:33.049','2026-08-18 06:17:33.049'),('cmsy9tdvd005z2qz1lru3z8b7','cmsy9tdvc005w2qz1alx78s03','cmsy9tdun00192qz1i3ny9igv',1,'2026-08-18 06:17:33.049','2026-08-18 06:17:33.049'),('cmsy9tdvd00602qz1wp82oa6b','cmsy9tdvc005w2qz1alx78s03','cmsy9tduo001b2qz1ptmolp1i',1,'2026-08-18 06:17:33.049','2026-08-18 06:17:33.049'),('cmsy9tdvd00612qz1f8afgzu8','cmsy9tdvc005w2qz1alx78s03','cmsy9tduo001d2qz1kb51evht',1,'2026-08-18 06:17:33.049','2026-08-18 06:17:33.049'),('cmsy9tdvd00622qz10q5jq5wt','cmsy9tdvc005w2qz1alx78s03','cmsy9tdup001f2qz1dwalapza',1,'2026-08-18 06:17:33.049','2026-08-18 06:17:33.049'),('cmsy9tdvd00632qz1oc48zs2w','cmsy9tdvc005w2qz1alx78s03','cmsy9tdup001h2qz1vvffy621',1,'2026-08-18 06:17:33.049','2026-08-18 06:17:33.049'),('cmsy9tdvd00642qz1b43a2c74','cmsy9tdvc005w2qz1alx78s03','cmsy9tduq001j2qz10oyvw4n2',1,'2026-08-18 06:17:33.049','2026-08-18 06:17:33.049'),('cmsy9tdvd00652qz1d391j5ei','cmsy9tdvc005w2qz1alx78s03','cmsy9tduq001l2qz1ze9t6mz1',1,'2026-08-18 06:17:33.049','2026-08-18 06:17:33.049'),('cmsy9tdvd00662qz1yifxsbxz','cmsy9tdvc005w2qz1alx78s03','cmsy9tduq001n2qz1ojv43f87',1,'2026-08-18 06:17:33.049','2026-08-18 06:17:33.049'),('cmsy9tdvd00672qz1qp58gvw6','cmsy9tdvc005w2qz1alx78s03','cmsy9tdur001p2qz15lsio0x4',1,'2026-08-18 06:17:33.049','2026-08-18 06:17:33.049'),('cmsy9tdvd00682qz1rp5ae3e0','cmsy9tdvc005w2qz1alx78s03','cmsy9tdus001r2qz1ajftn0vm',1,'2026-08-18 06:17:33.049','2026-08-18 06:17:33.049'),('cmsy9tdvd00692qz1he66n7be','cmsy9tdvc005w2qz1alx78s03','cmsy9tdus001t2qz169569kol',1,'2026-08-18 06:17:33.049','2026-08-18 06:17:33.049'),('cmsy9tdvd006a2qz1u9ntliri','cmsy9tdvc005w2qz1alx78s03','cmsy9tduu001v2qz1b0pqodk3',1,'2026-08-18 06:17:33.049','2026-08-18 06:17:33.049');
/*!40000 ALTER TABLE `service_serviceability` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_variants`
--

DROP TABLE IF EXISTS `service_variants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_variants` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `price_paise` int NOT NULL,
  `estimated_duration_minutes` int NOT NULL DEFAULT '60',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `sort_order` int NOT NULL DEFAULT '0',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `service_variants_service_id_code_key` (`service_id`,`code`),
  KEY `service_variants_service_id_active_sort_order_idx` (`service_id`,`active`,`sort_order`),
  CONSTRAINT `service_variants_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_variants`
--

LOCK TABLES `service_variants` WRITE;
/*!40000 ALTER TABLE `service_variants` DISABLE KEYS */;
INSERT INTO `service_variants` VALUES ('cmsy9tdvd006c2qz18nue9xlh','cmsy9tdv400442qz1ae52gykq','1 BHK','1BHK',NULL,249900,180,1,1,'2026-08-18 06:17:33.050','2026-08-18 06:17:33.050'),('cmsy9tdve006e2qz1ud7rwwg7','cmsy9tdv400442qz1ae52gykq','2 BHK','2BHK',NULL,349900,240,1,2,'2026-08-18 06:17:33.051','2026-08-18 06:17:33.051'),('cmsy9tdvf006g2qz14p0vi945','cmsy9tdv400442qz1ae52gykq','3 BHK','3BHK',NULL,449900,300,1,3,'2026-08-18 06:17:33.051','2026-08-18 06:17:33.051'),('cmsy9tdvf006i2qz1v2sg5aix','cmsy9tdv9005g2qz1wecu1v92','Washing machine','WASHING_MACHINE','Front-load, top-load or semi-automatic',34900,75,1,1,'2026-08-18 06:17:33.052','2026-08-18 06:17:33.052'),('cmsy9tdvg006k2qz1m3km5rv9','cmsy9tdv9005g2qz1wecu1v92','Refrigerator','REFRIGERATOR','Single or double door domestic unit',39900,75,1,2,'2026-08-18 06:17:33.052','2026-08-18 06:17:33.052'),('cmsy9tdvg006m2qz19kc9u9wd','cmsy9tdv9005g2qz1wecu1v92','Television','TELEVISION','LED/LCD diagnosis up to 55 inches',44900,75,1,3,'2026-08-18 06:17:33.053','2026-08-18 06:17:33.053');
/*!40000 ALTER TABLE `service_variants` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `services`
--

DROP TABLE IF EXISTS `services`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `services` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(140) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `short_description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `thumbnail_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `gallery` json DEFAULT NULL,
  `pricing_type` enum('FIXED','CUSTOM_QUOTE') COLLATE utf8mb4_unicode_ci NOT NULL,
  `base_price_paise` int DEFAULT NULL,
  `tax_rate_bps` int NOT NULL DEFAULT '1800',
  `estimated_duration_minutes` int NOT NULL DEFAULT '60',
  `inclusions` json DEFAULT NULL,
  `exclusions` json DEFAULT NULL,
  `customer_instructions` text COLLATE utf8mb4_unicode_ci,
  `technician_instructions` text COLLATE utf8mb4_unicode_ci,
  `warranty_text` text COLLATE utf8mb4_unicode_ci,
  `cancellation_text` text COLLATE utf8mb4_unicode_ci,
  `seo_title` varchar(160) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `seo_description` varchar(320) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `featured` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  `deleted_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `services_slug_key` (`slug`),
  UNIQUE KEY `services_code_key` (`code`),
  KEY `services_category_id_active_featured_idx` (`category_id`,`active`,`featured`),
  KEY `services_pricing_type_active_idx` (`pricing_type`,`active`),
  CONSTRAINT `services_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `services`
--

LOCK TABLES `services` WRITE;
/*!40000 ALTER TABLE `services` DISABLE KEYS */;
INSERT INTO `services` VALUES ('cmsy9tdv400442qz1ae52gykq','cmsy9tduw00202qz1jqvlga17','Full Home Cleaning','full-home-cleaning','HC-FULL','Full Home Cleaning by a verified WhyX professional.',NULL,NULL,NULL,'FIXED',199900,1800,240,'[\"Dusting\", \"Floor cleaning\", \"Bathroom surface cleaning\"]','[\"Pest control\", \"Exterior facade cleaning\"]',NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-08-18 06:17:33.041','2026-08-18 06:17:33.041',NULL),('cmsy9tdv6004k2qz1a7ue7kr8','cmsy9tduy002f2qz1u7ta0vey','Electrician Visit','electrician-visit','EL-VISIT','Electrician Visit by a verified WhyX professional.',NULL,NULL,NULL,'FIXED',29900,1800,60,'[\"Diagnosis\", \"Minor repair labour\"]','[\"Replacement parts\"]',NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-08-18 06:17:33.042','2026-08-18 06:17:33.042',NULL),('cmsy9tdv700502qz1qkggkyfz','cmsy9tdv0002u2qz1nedyer72','Plumber Visit','plumber-visit','PL-VISIT','Plumber Visit by a verified WhyX professional.',NULL,NULL,NULL,'FIXED',29900,1800,60,'[\"Diagnosis\", \"Minor repair labour\"]','[\"Replacement fixtures and parts\"]',NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-08-18 06:17:33.044','2026-08-18 06:17:33.044',NULL),('cmsy9tdv9005g2qz1wecu1v92','cmsy9tdv100392qz12eoxn0ox','Appliance Diagnosis Visit','appliance-diagnosis-visit','AP-DIAGNOSIS','Appliance Diagnosis Visit by a verified WhyX professional.',NULL,NULL,NULL,'FIXED',34900,1800,75,'[\"Symptom and safety assessment\", \"Basic electrical and functional diagnosis\", \"Repair recommendation with estimated parts\"]','[\"Replacement parts and extended repair labour\", \"Manufacturer warranty administration\"]',NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-08-18 06:17:33.045','2026-08-18 06:17:33.045',NULL),('cmsy9tdvc005w2qz1alx78s03','cmsy9tdv2003o2qz1xgy6c1my','Custom Furniture Repair','custom-furniture-repair','FR-CUSTOM','Custom Furniture Repair by a verified WhyX professional.',NULL,NULL,NULL,'CUSTOM_QUOTE',NULL,1800,120,'[\"Remote request assessment\"]','[\"Work before quotation acceptance\"]',NULL,NULL,NULL,NULL,NULL,NULL,1,1,'2026-08-18 06:17:33.048','2026-08-18 06:17:33.048',NULL);
/*!40000 ALTER TABLE `services` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `skills`
--

DROP TABLE IF EXISTS `skills`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `skills` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `skills_name_key` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `skills`
--

LOCK TABLES `skills` WRITE;
/*!40000 ALTER TABLE `skills` DISABLE KEYS */;
INSERT INTO `skills` VALUES ('cmsy9tdvl006v2qz1twvvejtp','General Home Services',NULL,1,'2026-08-18 06:17:33.058','2026-08-18 06:17:33.058');
/*!40000 ALTER TABLE `skills` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `states`
--

DROP TABLE IF EXISTS `states`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `states` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `states_code_key` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `states`
--

LOCK TABLES `states` WRITE;
/*!40000 ALTER TABLE `states` DISABLE KEYS */;
INSERT INTO `states` VALUES ('cmsy9tduj00112qz1mgl1zir8','Karnataka','KA',1,'2026-08-18 06:17:33.020','2026-08-18 06:17:33.020');
/*!40000 ALTER TABLE `states` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `system_settings`
--

DROP TABLE IF EXISTS `system_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `system_settings` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `key` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `value` json NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `public` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `system_settings_key_key` (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `system_settings`
--

LOCK TABLES `system_settings` WRITE;
/*!40000 ALTER TABLE `system_settings` DISABLE KEYS */;
INSERT INTO `system_settings` VALUES ('cmsy9tdvn006w2qz158p0bel1','company.name','\"WhyX\"',NULL,1,'2026-08-18 06:17:33.060','2026-08-18 06:17:33.060'),('cmsy9tdvo006x2qz1xvtnvq4t','company.timezone','\"Asia/Kolkata\"',NULL,1,'2026-08-18 06:17:33.061','2026-08-18 06:17:33.061'),('cmsy9tdvo006y2qz1l0ccfsjv','company.currency','\"INR\"',NULL,1,'2026-08-18 06:17:33.061','2026-08-18 06:17:33.061'),('cmsy9tdvp006z2qz1t853a3ml','quotation.expiryDays','7',NULL,0,'2026-08-18 06:17:33.061','2026-08-18 06:17:33.061'),('cmsy9tdvp00702qz1fmgleskz','booking.minimumLeadMinutes','120',NULL,0,'2026-08-18 06:17:33.062','2026-08-18 06:17:33.062'),('cmsy9tdvq00712qz1fd5o07ug','admin.public-settings','{\"gstNumber\": \"\", \"smsEnabled\": true, \"companyName\": \"WhyX Home Services\", \"pushEnabled\": true, \"emailEnabled\": true, \"inAppEnabled\": true, \"slotDuration\": \"120\", \"supportEmail\": \"support@whyx.in\", \"supportPhone\": \"+91 77568 73424\", \"invoicePrefix\": \"WHYX-INV\", \"whatsappEnabled\": false, \"bookingWindowDays\": \"30\", \"cancellationHours\": \"4\", \"bookingLeadMinutes\": \"90\", \"cancellationPolicy\": \"Cancellation eligibility and refund amounts are evaluated from the booking service, schedule and payment state. Manual overrides require a reason and audit log.\", \"quotationExpiryDays\": \"7\"}','Allowlisted non-secret business settings managed by the admin console.',0,'2026-08-18 06:17:33.062','2026-08-18 06:17:33.062'),('cmsy9tdvr00722qz1smtzudh5','notification.template.BOOKING_CREATED.IN_APP','{\"body\": \"Your WhyX service is scheduled for {{scheduled_at}}.\", \"event\": \"BOOKING_CREATED\", \"title\": \"Booking {{booking_reference}} received\", \"active\": true, \"channel\": \"IN_APP\"}','Notification template for BOOKING_CREATED on IN_APP.',0,'2026-08-18 06:17:33.063','2026-08-18 06:17:33.063'),('cmsy9tdvs00732qz1xw3upauc','notification.template.PAYMENT_SUCCESSFUL.IN_APP','{\"body\": \"Payment for {{booking_reference}} was received successfully.\", \"event\": \"PAYMENT_SUCCESSFUL\", \"title\": \"Payment received\", \"active\": true, \"channel\": \"IN_APP\"}','Notification template for PAYMENT_SUCCESSFUL on IN_APP.',0,'2026-08-18 06:17:33.064','2026-08-18 06:17:33.064'),('cmsy9tdvs00742qz1w3m7q2m2','notification.template.PAYMENT_FAILED.IN_APP','{\"body\": \"Payment for {{booking_reference}} was not completed.\", \"event\": \"PAYMENT_FAILED\", \"title\": \"Payment needs attention\", \"active\": true, \"channel\": \"IN_APP\"}','Notification template for PAYMENT_FAILED on IN_APP.',0,'2026-08-18 06:17:33.065','2026-08-18 06:17:33.065'),('cmsy9tdvt00752qz1fn0gujpd','notification.template.PROFESSIONAL_ASSIGNED.IN_APP','{\"body\": \"{{professional_name}} is assigned to {{booking_reference}}.\", \"event\": \"PROFESSIONAL_ASSIGNED\", \"title\": \"Professional assigned\", \"active\": true, \"channel\": \"IN_APP\"}','Notification template for PROFESSIONAL_ASSIGNED on IN_APP.',0,'2026-08-18 06:17:33.065','2026-08-18 06:17:33.065'),('cmsy9tdvt00762qz1o1f3tzp3','notification.template.TECHNICIAN_SCHEDULED.IN_APP','{\"body\": \"Your WhyX professional is scheduled for {{scheduled_at}}.\", \"event\": \"TECHNICIAN_SCHEDULED\", \"title\": \"Visit scheduled\", \"active\": true, \"channel\": \"IN_APP\"}','Notification template for TECHNICIAN_SCHEDULED on IN_APP.',0,'2026-08-18 06:17:33.065','2026-08-18 06:17:33.065'),('cmsy9tdvu00772qz1ms4bkxd7','notification.template.TECHNICIAN_EN_ROUTE.IN_APP','{\"body\": \"Your WhyX professional is travelling to your service address.\", \"event\": \"TECHNICIAN_EN_ROUTE\", \"title\": \"Professional en route\", \"active\": true, \"channel\": \"IN_APP\"}','Notification template for TECHNICIAN_EN_ROUTE on IN_APP.',0,'2026-08-18 06:17:33.066','2026-08-18 06:17:33.066'),('cmsy9tdvu00782qz1fn8el6fu','notification.template.QUOTATION_RECEIVED.IN_APP','{\"body\": \"We received your {{service_name}} quotation request.\", \"event\": \"QUOTATION_RECEIVED\", \"title\": \"Request {{quote_reference}} received\", \"active\": true, \"channel\": \"IN_APP\"}','Notification template for QUOTATION_RECEIVED on IN_APP.',0,'2026-08-18 06:17:33.066','2026-08-18 06:17:33.066'),('cmsy9tdvu00792qz13ayzex25','notification.template.ADDITIONAL_INFORMATION_REQUESTED.IN_APP','{\"body\": \"The WhyX team needs more information for {{quote_reference}}.\", \"event\": \"ADDITIONAL_INFORMATION_REQUESTED\", \"title\": \"More information requested\", \"active\": true, \"channel\": \"IN_APP\"}','Notification template for ADDITIONAL_INFORMATION_REQUESTED on IN_APP.',0,'2026-08-18 06:17:33.067','2026-08-18 06:17:33.067'),('cmsy9tdvv007a2qz1vjqhc48q','notification.template.QUOTATION_CREATED.IN_APP','{\"body\": \"Your quotation {{quote_reference}} is ready to review.\", \"event\": \"QUOTATION_CREATED\", \"title\": \"Quotation ready\", \"active\": true, \"channel\": \"IN_APP\"}','Notification template for QUOTATION_CREATED on IN_APP.',0,'2026-08-18 06:17:33.067','2026-08-18 06:17:33.067'),('cmsy9tdvv007b2qz1tv72v8oj','notification.template.QUOTATION_REVISED.IN_APP','{\"body\": \"A revised quotation is ready for {{quote_reference}}.\", \"event\": \"QUOTATION_REVISED\", \"title\": \"Quotation revised\", \"active\": true, \"channel\": \"IN_APP\"}','Notification template for QUOTATION_REVISED on IN_APP.',0,'2026-08-18 06:17:33.068','2026-08-18 06:17:33.068'),('cmsy9tdvv007c2qz17p7445on','notification.template.QUOTATION_ACCEPTED.IN_APP','{\"body\": \"Your accepted quotation is being prepared for scheduling.\", \"event\": \"QUOTATION_ACCEPTED\", \"title\": \"Quotation accepted\", \"active\": true, \"channel\": \"IN_APP\"}','Notification template for QUOTATION_ACCEPTED on IN_APP.',0,'2026-08-18 06:17:33.068','2026-08-18 06:17:33.068'),('cmsy9tdvw007d2qz1l7bv7jru','notification.template.QUOTATION_REJECTED.IN_APP','{\"body\": \"Quotation {{quote_reference}} was declined.\", \"event\": \"QUOTATION_REJECTED\", \"title\": \"Quotation declined\", \"active\": true, \"channel\": \"IN_APP\"}','Notification template for QUOTATION_REJECTED on IN_APP.',0,'2026-08-18 06:17:33.068','2026-08-18 06:17:33.068'),('cmsy9tdvw007e2qz1kjhch5ml','notification.template.ADDITIONAL_WORK_APPROVAL_REQUESTED.IN_APP','{\"body\": \"Review the additional work proposed for {{booking_reference}}.\", \"event\": \"ADDITIONAL_WORK_APPROVAL_REQUESTED\", \"title\": \"Additional work approval\", \"active\": true, \"channel\": \"IN_APP\"}','Notification template for ADDITIONAL_WORK_APPROVAL_REQUESTED on IN_APP.',0,'2026-08-18 06:17:33.069','2026-08-18 06:17:33.069'),('cmsy9tdvx007f2qz1hmp88pgc','notification.template.SERVICE_COMPLETED.IN_APP','{\"body\": \"Service {{booking_reference}} is complete. Thank you for choosing WhyX.\", \"event\": \"SERVICE_COMPLETED\", \"title\": \"Service completed\", \"active\": true, \"channel\": \"IN_APP\"}','Notification template for SERVICE_COMPLETED on IN_APP.',0,'2026-08-18 06:17:33.069','2026-08-18 06:17:33.069'),('cmsy9tdvx007g2qz1dyg03ous','notification.template.PAYMENT_OUTSTANDING.IN_APP','{\"body\": \"A balance remains outstanding for {{booking_reference}}.\", \"event\": \"PAYMENT_OUTSTANDING\", \"title\": \"Payment outstanding\", \"active\": true, \"channel\": \"IN_APP\"}','Notification template for PAYMENT_OUTSTANDING on IN_APP.',0,'2026-08-18 06:17:33.070','2026-08-18 06:17:33.070'),('cmsy9tdvy007h2qz1416j9l5t','notification.template.BOOKING_CANCELLED.IN_APP','{\"body\": \"Booking {{booking_reference}} has been cancelled.\", \"event\": \"BOOKING_CANCELLED\", \"title\": \"Booking cancelled\", \"active\": true, \"channel\": \"IN_APP\"}','Notification template for BOOKING_CANCELLED on IN_APP.',0,'2026-08-18 06:17:33.070','2026-08-18 06:17:33.070'),('cmsy9tdvy007i2qz13m3vimos','notification.template.REFUND_UPDATED.IN_APP','{\"body\": \"Your refund for {{booking_reference}} has been updated.\", \"event\": \"REFUND_UPDATED\", \"title\": \"Refund update\", \"active\": true, \"channel\": \"IN_APP\"}','Notification template for REFUND_UPDATED on IN_APP.',0,'2026-08-18 06:17:33.071','2026-08-18 06:17:33.071');
/*!40000 ALTER TABLE `system_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `system_user_roles`
--

DROP TABLE IF EXISTS `system_user_roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `system_user_roles` (
  `user_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`user_id`,`role_id`),
  KEY `system_user_roles_role_id_idx` (`role_id`),
  CONSTRAINT `system_user_roles_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `system_user_roles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `system_users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `system_user_roles`
--

LOCK TABLES `system_user_roles` WRITE;
/*!40000 ALTER TABLE `system_user_roles` DISABLE KEYS */;
INSERT INTO `system_user_roles` VALUES ('cmsy9tduc000w2qz192gehf9q','cmsy9tdtc00002qz1kx0tci4j','2026-08-18 06:17:33.015'),('cmsy9tduf000x2qz1yyl07uqf','cmsy9tdti00022qz1161bnwc4','2026-08-18 06:17:33.016'),('cmsy9tdug000y2qz1k1ydhdwd','cmsy9tdtk00042qz105ymjupz','2026-08-18 06:17:33.017'),('cmsy9tduh000z2qz1lmsf2480','cmsy9tdtl00062qz13tgtwowp','2026-08-18 06:17:33.018');
/*!40000 ALTER TABLE `system_user_roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `system_users`
--

DROP TABLE IF EXISTS `system_users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `system_users` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `mobile` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('ACTIVE','INACTIVE','SUSPENDED') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ACTIVE',
  `last_login_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  `deleted_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `system_users_mobile_key` (`mobile`),
  UNIQUE KEY `system_users_email_key` (`email`),
  KEY `system_users_status_idx` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `system_users`
--

LOCK TABLES `system_users` WRITE;
/*!40000 ALTER TABLE `system_users` DISABLE KEYS */;
INSERT INTO `system_users` VALUES ('cmsy9tduc000w2qz192gehf9q','WhyX Administrator','7756873424','admin@whyx.local','ACTIVE',NULL,'2026-08-18 06:17:33.013','2026-08-18 06:17:33.013',NULL),('cmsy9tduf000x2qz1yyl07uqf','Operations Manager','9000000002','manager@whyx.local','ACTIVE',NULL,'2026-08-18 06:17:33.016','2026-08-18 06:17:33.016',NULL),('cmsy9tdug000y2qz1k1ydhdwd','Ravi In-house','9000000003','ravi@whyx.local','ACTIVE',NULL,'2026-08-18 06:17:33.017','2026-08-18 06:17:33.017',NULL),('cmsy9tduh000z2qz1lmsf2480','Kiran Contractor','9000000004','kiran@whyx.local','ACTIVE',NULL,'2026-08-18 06:17:33.018','2026-08-18 06:17:33.018',NULL);
/*!40000 ALTER TABLE `system_users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping events for database 'whyx'
--

--
-- Dumping routines for database 'whyx'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-08-18 11:47:33
