-- CreateTable
CREATE TABLE `roles` (
    `id` VARCHAR(30) NOT NULL,
    `name` ENUM('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'ACCOUNTS', 'EMPLOYEE', 'SERVICE_PROFESSIONAL', 'CONTRACTOR') NOT NULL,
    `description` VARCHAR(255) NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `roles_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `permissions` (
    `id` VARCHAR(30) NOT NULL,
    `key` VARCHAR(100) NOT NULL,
    `description` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `permissions_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `role_permissions` (
    `role_id` VARCHAR(30) NOT NULL,
    `permission_id` VARCHAR(30) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `role_permissions_permission_id_idx`(`permission_id`),
    PRIMARY KEY (`role_id`, `permission_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `system_users` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `mobile` VARCHAR(15) NOT NULL,
    `email` VARCHAR(191) NULL,
    `status` ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
    `last_login_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `system_users_mobile_key`(`mobile`),
    UNIQUE INDEX `system_users_email_key`(`email`),
    INDEX `system_users_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `system_user_roles` (
    `user_id` VARCHAR(30) NOT NULL,
    `role_id` VARCHAR(30) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `system_user_roles_role_id_idx`(`role_id`),
    PRIMARY KEY (`user_id`, `role_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `customers` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `mobile` VARCHAR(15) NOT NULL,
    `mobile_verified` BOOLEAN NOT NULL DEFAULT false,
    `email` VARCHAR(191) NULL,
    `profile_image` VARCHAR(500) NULL,
    `status` ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
    `last_login_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `customers_mobile_key`(`mobile`),
    UNIQUE INDEX `customers_email_key`(`email`),
    INDEX `customers_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `customer_addresses` (
    `id` VARCHAR(30) NOT NULL,
    `customer_id` VARCHAR(30) NOT NULL,
    `label` VARCHAR(40) NOT NULL,
    `recipient_name` VARCHAR(120) NOT NULL,
    `mobile` VARCHAR(15) NOT NULL,
    `house_building` VARCHAR(191) NOT NULL,
    `street` VARCHAR(191) NULL,
    `landmark` VARCHAR(191) NULL,
    `locality` VARCHAR(120) NOT NULL,
    `city` VARCHAR(100) NOT NULL,
    `state` VARCHAR(100) NOT NULL,
    `pincode` CHAR(6) NOT NULL,
    `latitude` DECIMAL(10, 7) NULL,
    `longitude` DECIMAL(10, 7) NULL,
    `is_default` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    INDEX `customer_addresses_customer_id_is_default_idx`(`customer_id`, `is_default`),
    INDEX `customer_addresses_pincode_idx`(`pincode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `otp_requests` (
    `id` VARCHAR(30) NOT NULL,
    `mobile` VARCHAR(15) NOT NULL,
    `actor_type` ENUM('CUSTOMER', 'SYSTEM_USER') NOT NULL,
    `purpose` ENUM('LOGIN', 'REGISTRATION', 'MOBILE_VERIFICATION', 'SENSITIVE_ACTION') NOT NULL,
    `otp_hash` VARCHAR(255) NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `resend_after` DATETIME(3) NOT NULL,
    `attempts` INTEGER NOT NULL DEFAULT 0,
    `max_attempts` INTEGER NOT NULL DEFAULT 5,
    `consumed_at` DATETIME(3) NULL,
    `request_ip_hash` VARCHAR(64) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `otp_requests_mobile_actor_type_purpose_created_at_idx`(`mobile`, `actor_type`, `purpose`, `created_at`),
    INDEX `otp_requests_expires_at_idx`(`expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `refresh_sessions` (
    `id` VARCHAR(30) NOT NULL,
    `subject_id` VARCHAR(30) NOT NULL,
    `actor_type` ENUM('CUSTOMER', 'SYSTEM_USER') NOT NULL,
    `token_hash` VARCHAR(64) NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `revoked_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `refresh_sessions_token_hash_key`(`token_hash`),
    INDEX `refresh_sessions_subject_id_actor_type_idx`(`subject_id`, `actor_type`),
    INDEX `refresh_sessions_expires_at_idx`(`expires_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `states` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `code` VARCHAR(10) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `states_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cities` (
    `id` VARCHAR(30) NOT NULL,
    `state_id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `slug` VARCHAR(120) NOT NULL,
    `district` VARCHAR(100) NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cities_slug_key`(`slug`),
    INDEX `cities_state_id_active_idx`(`state_id`, `active`),
    UNIQUE INDEX `cities_state_id_name_key`(`state_id`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pincodes` (
    `id` VARCHAR(30) NOT NULL,
    `city_id` VARCHAR(30) NOT NULL,
    `code` CHAR(6) NOT NULL,
    `locality` VARCHAR(120) NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pincodes_code_key`(`code`),
    INDEX `pincodes_city_id_active_idx`(`city_id`, `active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `categories` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `slug` VARCHAR(140) NOT NULL,
    `code` VARCHAR(40) NOT NULL,
    `short_description` VARCHAR(255) NULL,
    `detailed_description` TEXT NULL,
    `icon_url` VARCHAR(500) NULL,
    `thumbnail_url` VARCHAR(500) NULL,
    `banner_url` VARCHAR(500) NULL,
    `seo_title` VARCHAR(160) NULL,
    `seo_description` VARCHAR(320) NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `featured` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `categories_slug_key`(`slug`),
    UNIQUE INDEX `categories_code_key`(`code`),
    INDEX `categories_active_sort_order_idx`(`active`, `sort_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `category_serviceability` (
    `id` VARCHAR(30) NOT NULL,
    `category_id` VARCHAR(30) NOT NULL,
    `pincode_id` VARCHAR(30) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `category_serviceability_pincode_id_active_idx`(`pincode_id`, `active`),
    UNIQUE INDEX `category_serviceability_category_id_pincode_id_key`(`category_id`, `pincode_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `services` (
    `id` VARCHAR(30) NOT NULL,
    `category_id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(140) NOT NULL,
    `slug` VARCHAR(160) NOT NULL,
    `code` VARCHAR(50) NOT NULL,
    `short_description` VARCHAR(255) NULL,
    `description` TEXT NULL,
    `thumbnail_url` VARCHAR(500) NULL,
    `gallery` JSON NULL,
    `pricing_type` ENUM('FIXED', 'CUSTOM_QUOTE') NOT NULL,
    `base_price_paise` INTEGER NULL,
    `tax_rate_bps` INTEGER NOT NULL DEFAULT 1800,
    `estimated_duration_minutes` INTEGER NOT NULL DEFAULT 60,
    `inclusions` JSON NULL,
    `exclusions` JSON NULL,
    `customer_instructions` TEXT NULL,
    `technician_instructions` TEXT NULL,
    `warranty_text` TEXT NULL,
    `cancellation_text` TEXT NULL,
    `seo_title` VARCHAR(160) NULL,
    `seo_description` VARCHAR(320) NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `featured` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `services_slug_key`(`slug`),
    UNIQUE INDEX `services_code_key`(`code`),
    INDEX `services_category_id_active_featured_idx`(`category_id`, `active`, `featured`),
    INDEX `services_pricing_type_active_idx`(`pricing_type`, `active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `service_variants` (
    `id` VARCHAR(30) NOT NULL,
    `service_id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `code` VARCHAR(50) NOT NULL,
    `description` VARCHAR(255) NULL,
    `price_paise` INTEGER NOT NULL,
    `estimated_duration_minutes` INTEGER NOT NULL DEFAULT 60,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `service_variants_service_id_active_sort_order_idx`(`service_id`, `active`, `sort_order`),
    UNIQUE INDEX `service_variants_service_id_code_key`(`service_id`, `code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `service_addons` (
    `id` VARCHAR(30) NOT NULL,
    `service_id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `description` VARCHAR(255) NULL,
    `price_paise` INTEGER NOT NULL,
    `tax_rate_bps` INTEGER NOT NULL DEFAULT 1800,
    `image_url` VARCHAR(500) NULL,
    `estimated_additional_duration_minutes` INTEGER NOT NULL DEFAULT 0,
    `maximum_quantity` INTEGER NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `service_addons_service_id_active_sort_order_idx`(`service_id`, `active`, `sort_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `service_custom_fields` (
    `id` VARCHAR(30) NOT NULL,
    `service_id` VARCHAR(30) NOT NULL,
    `label` VARCHAR(120) NOT NULL,
    `field_key` VARCHAR(80) NOT NULL,
    `field_type` VARCHAR(40) NOT NULL,
    `placeholder` VARCHAR(191) NULL,
    `help_text` VARCHAR(255) NULL,
    `required` BOOLEAN NOT NULL DEFAULT false,
    `validation` JSON NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `service_custom_fields_service_id_active_sort_order_idx`(`service_id`, `active`, `sort_order`),
    UNIQUE INDEX `service_custom_fields_service_id_field_key_key`(`service_id`, `field_key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `service_custom_field_options` (
    `id` VARCHAR(30) NOT NULL,
    `field_id` VARCHAR(30) NOT NULL,
    `label` VARCHAR(120) NOT NULL,
    `value` VARCHAR(120) NOT NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `service_custom_field_options_field_id_value_key`(`field_id`, `value`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `service_serviceability` (
    `id` VARCHAR(30) NOT NULL,
    `service_id` VARCHAR(30) NOT NULL,
    `pincode_id` VARCHAR(30) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `service_serviceability_pincode_id_active_idx`(`pincode_id`, `active`),
    UNIQUE INDEX `service_serviceability_service_id_pincode_id_key`(`service_id`, `pincode_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `carts` (
    `id` VARCHAR(30) NOT NULL,
    `token` VARCHAR(64) NOT NULL,
    `customer_id` VARCHAR(30) NULL,
    `pincode_id` VARCHAR(30) NULL,
    `status` ENUM('ACTIVE', 'CHECKED_OUT', 'ABANDONED') NOT NULL DEFAULT 'ACTIVE',
    `coupon_code` VARCHAR(50) NULL,
    `discount_paise` INTEGER NOT NULL DEFAULT 0,
    `expires_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `carts_token_key`(`token`),
    INDEX `carts_customer_id_status_idx`(`customer_id`, `status`),
    INDEX `carts_pincode_id_status_idx`(`pincode_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cart_items` (
    `id` VARCHAR(30) NOT NULL,
    `cart_id` VARCHAR(30) NOT NULL,
    `service_id` VARCHAR(30) NOT NULL,
    `variant_id` VARCHAR(30) NULL,
    `quantity` INTEGER NOT NULL DEFAULT 1,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `cart_items_cart_id_idx`(`cart_id`),
    INDEX `cart_items_service_id_idx`(`service_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cart_item_addons` (
    `id` VARCHAR(30) NOT NULL,
    `cart_item_id` VARCHAR(30) NOT NULL,
    `addon_id` VARCHAR(30) NOT NULL,
    `quantity` INTEGER NOT NULL DEFAULT 1,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `cart_item_addons_addon_id_idx`(`addon_id`),
    UNIQUE INDEX `cart_item_addons_cart_item_id_addon_id_key`(`cart_item_id`, `addon_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `quote_requests` (
    `id` VARCHAR(30) NOT NULL,
    `reference` VARCHAR(30) NOT NULL,
    `customer_id` VARCHAR(30) NOT NULL,
    `service_id` VARCHAR(30) NOT NULL,
    `pincode_id` VARCHAR(30) NOT NULL,
    `address_snapshot` JSON NOT NULL,
    `service_snapshot` JSON NOT NULL,
    `status` ENUM('SUBMITTED', 'UNDER_REVIEW', 'MORE_INFO_REQUIRED', 'QUOTED', 'ACCEPTED', 'REJECTED', 'CLOSED') NOT NULL DEFAULT 'SUBMITTED',
    `rejection_reason` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `quote_requests_reference_key`(`reference`),
    INDEX `quote_requests_customer_id_status_created_at_idx`(`customer_id`, `status`, `created_at`),
    INDEX `quote_requests_service_id_status_idx`(`service_id`, `status`),
    INDEX `quote_requests_pincode_id_status_idx`(`pincode_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `quote_request_answers` (
    `id` VARCHAR(30) NOT NULL,
    `quote_request_id` VARCHAR(30) NOT NULL,
    `field_id` VARCHAR(30) NOT NULL,
    `value` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `quote_request_answers_quote_request_id_field_id_key`(`quote_request_id`, `field_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `quote_messages` (
    `id` VARCHAR(30) NOT NULL,
    `quote_request_id` VARCHAR(30) NOT NULL,
    `actor_type` ENUM('CUSTOMER', 'SYSTEM_USER') NOT NULL,
    `actor_id` VARCHAR(30) NOT NULL,
    `message` TEXT NOT NULL,
    `attachments` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `quote_messages_quote_request_id_created_at_idx`(`quote_request_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `quotations` (
    `id` VARCHAR(30) NOT NULL,
    `quote_request_id` VARCHAR(30) NOT NULL,
    `current_revision_id` VARCHAR(30) NULL,
    `status` ENUM('DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'SUPERSEDED') NOT NULL DEFAULT 'DRAFT',
    `accepted_at` DATETIME(3) NULL,
    `rejected_at` DATETIME(3) NULL,
    `rejection_reason` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `quotations_current_revision_id_key`(`current_revision_id`),
    INDEX `quotations_quote_request_id_status_idx`(`quote_request_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `quotation_revisions` (
    `id` VARCHAR(30) NOT NULL,
    `quotation_id` VARCHAR(30) NOT NULL,
    `revision_number` INTEGER NOT NULL,
    `subtotal_paise` INTEGER NOT NULL,
    `discount_paise` INTEGER NOT NULL DEFAULT 0,
    `tax_paise` INTEGER NOT NULL,
    `total_paise` INTEGER NOT NULL,
    `currency` CHAR(3) NOT NULL DEFAULT 'INR',
    `terms` TEXT NULL,
    `valid_until` DATETIME(3) NULL,
    `created_by_user_id` VARCHAR(30) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `quotation_revisions_quotation_id_revision_number_key`(`quotation_id`, `revision_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `quotation_items` (
    `id` VARCHAR(30) NOT NULL,
    `revision_id` VARCHAR(30) NOT NULL,
    `description` VARCHAR(255) NOT NULL,
    `quantity` INTEGER NOT NULL DEFAULT 1,
    `unit_price_paise` INTEGER NOT NULL,
    `tax_rate_bps` INTEGER NOT NULL,
    `line_subtotal_paise` INTEGER NOT NULL,
    `line_tax_paise` INTEGER NOT NULL,
    `line_total_paise` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `quotation_items_revision_id_idx`(`revision_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `quotation_status_history` (
    `id` VARCHAR(30) NOT NULL,
    `quote_request_id` VARCHAR(30) NOT NULL,
    `from_status` ENUM('SUBMITTED', 'UNDER_REVIEW', 'MORE_INFO_REQUIRED', 'QUOTED', 'ACCEPTED', 'REJECTED', 'CLOSED') NULL,
    `to_status` ENUM('SUBMITTED', 'UNDER_REVIEW', 'MORE_INFO_REQUIRED', 'QUOTED', 'ACCEPTED', 'REJECTED', 'CLOSED') NOT NULL,
    `actor_type` ENUM('CUSTOMER', 'SYSTEM_USER') NOT NULL,
    `actor_id` VARCHAR(30) NOT NULL,
    `reason` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `quotation_status_history_quote_request_id_created_at_idx`(`quote_request_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `service_requests` (
    `id` VARCHAR(30) NOT NULL,
    `reference` VARCHAR(30) NOT NULL,
    `idempotency_key` VARCHAR(100) NULL,
    `customer_id` VARCHAR(30) NOT NULL,
    `pincode_id` VARCHAR(30) NOT NULL,
    `quote_request_id` VARCHAR(30) NULL,
    `quotation_id` VARCHAR(30) NULL,
    `source` ENUM('CART', 'QUOTATION', 'ADMIN') NOT NULL,
    `status` ENUM('CREATED', 'PAYMENT_PENDING', 'CONFIRMED', 'AWAITING_ASSIGNMENT', 'ASSIGNED', 'EMPLOYEE_ACKNOWLEDGED', 'VISIT_SCHEDULED', 'EN_ROUTE', 'ARRIVED', 'SERVICE_STARTED', 'WORK_IN_PROGRESS', 'ADDITIONAL_WORK_APPROVAL_PENDING', 'SERVICE_COMPLETED_BY_EMPLOYEE', 'CUSTOMER_CONFIRMATION_PENDING', 'COMPLETED', 'CANCELLED', 'REFUND_PENDING', 'REFUNDED', 'ON_HOLD') NOT NULL DEFAULT 'CREATED',
    `address_snapshot` JSON NOT NULL,
    `scheduled_start` DATETIME(3) NOT NULL,
    `scheduled_end` DATETIME(3) NOT NULL,
    `timezone` VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
    `subtotal_paise` INTEGER NOT NULL,
    `discount_paise` INTEGER NOT NULL DEFAULT 0,
    `tax_paise` INTEGER NOT NULL,
    `additional_work_paise` INTEGER NOT NULL DEFAULT 0,
    `grand_total_paise` INTEGER NOT NULL,
    `amount_paid_paise` INTEGER NOT NULL DEFAULT 0,
    `currency` CHAR(3) NOT NULL DEFAULT 'INR',
    `cancellation_reason` TEXT NULL,
    `customer_closed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `service_requests_reference_key`(`reference`),
    UNIQUE INDEX `service_requests_idempotency_key_key`(`idempotency_key`),
    INDEX `service_requests_customer_id_status_created_at_idx`(`customer_id`, `status`, `created_at`),
    INDEX `service_requests_pincode_id_status_scheduled_start_idx`(`pincode_id`, `status`, `scheduled_start`),
    INDEX `service_requests_status_scheduled_start_idx`(`status`, `scheduled_start`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `service_request_items` (
    `id` VARCHAR(30) NOT NULL,
    `service_request_id` VARCHAR(30) NOT NULL,
    `catalogue_service_id` VARCHAR(30) NULL,
    `service_name` VARCHAR(140) NOT NULL,
    `service_code` VARCHAR(50) NOT NULL,
    `variant_name` VARCHAR(120) NULL,
    `quantity` INTEGER NOT NULL,
    `unit_price_paise` INTEGER NOT NULL,
    `tax_rate_bps` INTEGER NOT NULL,
    `line_subtotal_paise` INTEGER NOT NULL,
    `line_tax_paise` INTEGER NOT NULL,
    `line_total_paise` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `service_request_items_service_request_id_idx`(`service_request_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `service_request_addons` (
    `id` VARCHAR(30) NOT NULL,
    `service_request_item_id` VARCHAR(30) NOT NULL,
    `addon_name` VARCHAR(120) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `unit_price_paise` INTEGER NOT NULL,
    `tax_rate_bps` INTEGER NOT NULL,
    `line_subtotal_paise` INTEGER NOT NULL,
    `line_tax_paise` INTEGER NOT NULL,
    `line_total_paise` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `service_request_addons_service_request_item_id_idx`(`service_request_item_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `service_request_status_history` (
    `id` VARCHAR(30) NOT NULL,
    `service_request_id` VARCHAR(30) NOT NULL,
    `from_status` ENUM('CREATED', 'PAYMENT_PENDING', 'CONFIRMED', 'AWAITING_ASSIGNMENT', 'ASSIGNED', 'EMPLOYEE_ACKNOWLEDGED', 'VISIT_SCHEDULED', 'EN_ROUTE', 'ARRIVED', 'SERVICE_STARTED', 'WORK_IN_PROGRESS', 'ADDITIONAL_WORK_APPROVAL_PENDING', 'SERVICE_COMPLETED_BY_EMPLOYEE', 'CUSTOMER_CONFIRMATION_PENDING', 'COMPLETED', 'CANCELLED', 'REFUND_PENDING', 'REFUNDED', 'ON_HOLD') NULL,
    `to_status` ENUM('CREATED', 'PAYMENT_PENDING', 'CONFIRMED', 'AWAITING_ASSIGNMENT', 'ASSIGNED', 'EMPLOYEE_ACKNOWLEDGED', 'VISIT_SCHEDULED', 'EN_ROUTE', 'ARRIVED', 'SERVICE_STARTED', 'WORK_IN_PROGRESS', 'ADDITIONAL_WORK_APPROVAL_PENDING', 'SERVICE_COMPLETED_BY_EMPLOYEE', 'CUSTOMER_CONFIRMATION_PENDING', 'COMPLETED', 'CANCELLED', 'REFUND_PENDING', 'REFUNDED', 'ON_HOLD') NOT NULL,
    `actor_type` ENUM('CUSTOMER', 'SYSTEM_USER') NOT NULL,
    `actor_id` VARCHAR(30) NOT NULL,
    `reason` TEXT NULL,
    `metadata` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `service_request_status_history_service_request_id_created_at_idx`(`service_request_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `employees` (
    `id` VARCHAR(30) NOT NULL,
    `system_user_id` VARCHAR(30) NOT NULL,
    `employee_code` VARCHAR(40) NOT NULL,
    `employment_type` ENUM('IN_HOUSE', 'THIRD_PARTY') NOT NULL,
    `profile_image` VARCHAR(500) NULL,
    `joining_date` DATE NULL,
    `address` TEXT NULL,
    `city_id` VARCHAR(30) NULL,
    `pincode_id` VARCHAR(30) NULL,
    `service_radius_km` INTEGER NULL,
    `available` BOOLEAN NOT NULL DEFAULT true,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `notes` TEXT NULL,
    `payout_rule` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `employees_system_user_id_key`(`system_user_id`),
    UNIQUE INDEX `employees_employee_code_key`(`employee_code`),
    INDEX `employees_city_id_active_available_idx`(`city_id`, `active`, `available`),
    INDEX `employees_pincode_id_active_available_idx`(`pincode_id`, `active`, `available`),
    INDEX `employees_employment_type_active_idx`(`employment_type`, `active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `skills` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `description` VARCHAR(255) NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `skills_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `employee_skills` (
    `employee_id` VARCHAR(30) NOT NULL,
    `skill_id` VARCHAR(30) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `employee_skills_skill_id_idx`(`skill_id`),
    PRIMARY KEY (`employee_id`, `skill_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `employee_services` (
    `employee_id` VARCHAR(30) NOT NULL,
    `service_id` VARCHAR(30) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `employee_services_service_id_idx`(`service_id`),
    PRIMARY KEY (`employee_id`, `service_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `service_request_assignments` (
    `id` VARCHAR(30) NOT NULL,
    `service_request_id` VARCHAR(30) NOT NULL,
    `employee_id` VARCHAR(30) NOT NULL,
    `status` ENUM('ACTIVE', 'REASSIGNED', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'ACTIVE',
    `assigned_by_user_id` VARCHAR(30) NOT NULL,
    `reason` TEXT NULL,
    `acknowledged_at` DATETIME(3) NULL,
    `ended_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `service_request_assignments_service_request_id_status_idx`(`service_request_id`, `status`),
    INDEX `service_request_assignments_employee_id_status_created_at_idx`(`employee_id`, `status`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `service_photos` (
    `id` VARCHAR(30) NOT NULL,
    `service_request_id` VARCHAR(30) NOT NULL,
    `uploader_type` ENUM('CUSTOMER', 'SYSTEM_USER') NOT NULL,
    `uploader_id` VARCHAR(30) NOT NULL,
    `photo_type` ENUM('BEFORE', 'AFTER', 'DURING', 'ISSUE', 'OTHER') NOT NULL,
    `storage_key` VARCHAR(500) NOT NULL,
    `caption` VARCHAR(255) NULL,
    `latitude` DECIMAL(10, 7) NULL,
    `longitude` DECIMAL(10, 7) NULL,
    `captured_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `service_photos_service_request_id_photo_type_created_at_idx`(`service_request_id`, `photo_type`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `service_notes` (
    `id` VARCHAR(30) NOT NULL,
    `service_request_id` VARCHAR(30) NOT NULL,
    `actor_type` ENUM('CUSTOMER', 'SYSTEM_USER') NOT NULL,
    `actor_id` VARCHAR(30) NOT NULL,
    `note` TEXT NOT NULL,
    `visible_to_customer` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `service_notes_service_request_id_created_at_idx`(`service_request_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `additional_work_requests` (
    `id` VARCHAR(30) NOT NULL,
    `service_request_id` VARCHAR(30) NOT NULL,
    `proposed_by_user_id` VARCHAR(30) NOT NULL,
    `description` TEXT NOT NULL,
    `status` ENUM('PROPOSED', 'APPROVED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'PROPOSED',
    `subtotal_paise` INTEGER NOT NULL,
    `tax_paise` INTEGER NOT NULL,
    `total_paise` INTEGER NOT NULL,
    `photos` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `additional_work_requests_service_request_id_status_idx`(`service_request_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `additional_work_items` (
    `id` VARCHAR(30) NOT NULL,
    `additional_work_request_id` VARCHAR(30) NOT NULL,
    `description` VARCHAR(255) NOT NULL,
    `quantity` INTEGER NOT NULL DEFAULT 1,
    `unit_price_paise` INTEGER NOT NULL,
    `tax_rate_bps` INTEGER NOT NULL,
    `line_total_paise` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `additional_work_items_additional_work_request_id_idx`(`additional_work_request_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `additional_work_approvals` (
    `id` VARCHAR(30) NOT NULL,
    `additional_work_request_id` VARCHAR(30) NOT NULL,
    `approved` BOOLEAN NOT NULL,
    `actor_type` ENUM('CUSTOMER', 'SYSTEM_USER') NOT NULL,
    `actor_id` VARCHAR(30) NOT NULL,
    `reason` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `additional_work_approvals_additional_work_request_id_created_idx`(`additional_work_request_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payments` (
    `id` VARCHAR(30) NOT NULL,
    `reference` VARCHAR(40) NOT NULL,
    `service_request_id` VARCHAR(30) NOT NULL,
    `customer_id` VARCHAR(30) NOT NULL,
    `amount_paise` INTEGER NOT NULL,
    `currency` CHAR(3) NOT NULL DEFAULT 'INR',
    `provider` VARCHAR(50) NOT NULL,
    `provider_transaction_id` VARCHAR(191) NULL,
    `method` ENUM('ONLINE_GATEWAY', 'UPI', 'CARD', 'NET_BANKING', 'CASH', 'MANUAL', 'WALLET') NOT NULL,
    `status` ENUM('PENDING', 'INITIATED', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'CANCELLED', 'REFUND_PENDING', 'REFUNDED', 'PARTIALLY_REFUNDED') NOT NULL DEFAULT 'PENDING',
    `reconciliation_status` ENUM('PENDING', 'MATCHED', 'MISMATCH') NOT NULL DEFAULT 'PENDING',
    `provider_metadata` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `payments_reference_key`(`reference`),
    INDEX `payments_service_request_id_status_idx`(`service_request_id`, `status`),
    INDEX `payments_customer_id_status_created_at_idx`(`customer_id`, `status`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_transactions` (
    `id` VARCHAR(30) NOT NULL,
    `payment_id` VARCHAR(30) NOT NULL,
    `idempotency_key` VARCHAR(100) NOT NULL,
    `from_status` ENUM('PENDING', 'INITIATED', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'CANCELLED', 'REFUND_PENDING', 'REFUNDED', 'PARTIALLY_REFUNDED') NULL,
    `to_status` ENUM('PENDING', 'INITIATED', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'CANCELLED', 'REFUND_PENDING', 'REFUNDED', 'PARTIALLY_REFUNDED') NOT NULL,
    `provider_transaction_id` VARCHAR(191) NULL,
    `amount_paise` INTEGER NOT NULL,
    `metadata` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `payment_transactions_idempotency_key_key`(`idempotency_key`),
    INDEX `payment_transactions_payment_id_created_at_idx`(`payment_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `refunds` (
    `id` VARCHAR(30) NOT NULL,
    `payment_id` VARCHAR(30) NOT NULL,
    `reference` VARCHAR(40) NOT NULL,
    `amount_paise` INTEGER NOT NULL,
    `status` ENUM('PENDING', 'INITIATED', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'CANCELLED', 'REFUND_PENDING', 'REFUNDED', 'PARTIALLY_REFUNDED') NOT NULL DEFAULT 'REFUND_PENDING',
    `reason` TEXT NULL,
    `provider_transaction_id` VARCHAR(191) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `refunds_reference_key`(`reference`),
    INDEX `refunds_payment_id_status_idx`(`payment_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `invoices` (
    `id` VARCHAR(30) NOT NULL,
    `invoice_number` VARCHAR(40) NOT NULL,
    `service_request_id` VARCHAR(30) NOT NULL,
    `billing_snapshot` JSON NOT NULL,
    `line_items` JSON NOT NULL,
    `subtotal_paise` INTEGER NOT NULL,
    `discount_paise` INTEGER NOT NULL,
    `tax_paise` INTEGER NOT NULL,
    `total_paise` INTEGER NOT NULL,
    `amount_paid_paise` INTEGER NOT NULL,
    `outstanding_paise` INTEGER NOT NULL,
    `status` VARCHAR(30) NOT NULL,
    `issue_date` DATE NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `invoices_invoice_number_key`(`invoice_number`),
    UNIQUE INDEX `invoices_service_request_id_key`(`service_request_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notifications` (
    `id` VARCHAR(30) NOT NULL,
    `customer_id` VARCHAR(30) NULL,
    `recipient_id` VARCHAR(30) NOT NULL,
    `actor_type` ENUM('CUSTOMER', 'SYSTEM_USER') NOT NULL,
    `event` VARCHAR(80) NOT NULL,
    `channel` ENUM('IN_APP', 'EMAIL', 'SMS', 'WHATSAPP', 'PUSH') NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `body` TEXT NOT NULL,
    `payload` JSON NULL,
    `status` ENUM('QUEUED', 'SENT', 'FAILED', 'READ') NOT NULL DEFAULT 'QUEUED',
    `sent_at` DATETIME(3) NULL,
    `read_at` DATETIME(3) NULL,
    `error` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `notifications_recipient_id_actor_type_status_created_at_idx`(`recipient_id`, `actor_type`, `status`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_logs` (
    `id` VARCHAR(30) NOT NULL,
    `user_id` VARCHAR(30) NULL,
    `action` VARCHAR(100) NOT NULL,
    `entity_type` VARCHAR(80) NOT NULL,
    `entity_id` VARCHAR(64) NOT NULL,
    `previous_value` JSON NULL,
    `new_value` JSON NULL,
    `ip_address` VARCHAR(64) NULL,
    `user_agent` VARCHAR(500) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `audit_logs_entity_type_entity_id_created_at_idx`(`entity_type`, `entity_id`, `created_at`),
    INDEX `audit_logs_user_id_created_at_idx`(`user_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `system_settings` (
    `id` VARCHAR(30) NOT NULL,
    `key` VARCHAR(100) NOT NULL,
    `value` JSON NOT NULL,
    `description` VARCHAR(255) NULL,
    `public` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `system_settings_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `role_permissions_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `role_permissions_permission_id_fkey` FOREIGN KEY (`permission_id`) REFERENCES `permissions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `system_user_roles` ADD CONSTRAINT `system_user_roles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `system_users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `system_user_roles` ADD CONSTRAINT `system_user_roles_role_id_fkey` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `customer_addresses` ADD CONSTRAINT `customer_addresses_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cities` ADD CONSTRAINT `cities_state_id_fkey` FOREIGN KEY (`state_id`) REFERENCES `states`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pincodes` ADD CONSTRAINT `pincodes_city_id_fkey` FOREIGN KEY (`city_id`) REFERENCES `cities`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `category_serviceability` ADD CONSTRAINT `category_serviceability_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `category_serviceability` ADD CONSTRAINT `category_serviceability_pincode_id_fkey` FOREIGN KEY (`pincode_id`) REFERENCES `pincodes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `services` ADD CONSTRAINT `services_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_variants` ADD CONSTRAINT `service_variants_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_addons` ADD CONSTRAINT `service_addons_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_custom_fields` ADD CONSTRAINT `service_custom_fields_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_custom_field_options` ADD CONSTRAINT `service_custom_field_options_field_id_fkey` FOREIGN KEY (`field_id`) REFERENCES `service_custom_fields`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_serviceability` ADD CONSTRAINT `service_serviceability_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_serviceability` ADD CONSTRAINT `service_serviceability_pincode_id_fkey` FOREIGN KEY (`pincode_id`) REFERENCES `pincodes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `carts` ADD CONSTRAINT `carts_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `carts` ADD CONSTRAINT `carts_pincode_id_fkey` FOREIGN KEY (`pincode_id`) REFERENCES `pincodes`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cart_items` ADD CONSTRAINT `cart_items_cart_id_fkey` FOREIGN KEY (`cart_id`) REFERENCES `carts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cart_items` ADD CONSTRAINT `cart_items_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cart_items` ADD CONSTRAINT `cart_items_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `service_variants`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cart_item_addons` ADD CONSTRAINT `cart_item_addons_cart_item_id_fkey` FOREIGN KEY (`cart_item_id`) REFERENCES `cart_items`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cart_item_addons` ADD CONSTRAINT `cart_item_addons_addon_id_fkey` FOREIGN KEY (`addon_id`) REFERENCES `service_addons`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `quote_requests` ADD CONSTRAINT `quote_requests_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `quote_requests` ADD CONSTRAINT `quote_requests_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `quote_requests` ADD CONSTRAINT `quote_requests_pincode_id_fkey` FOREIGN KEY (`pincode_id`) REFERENCES `pincodes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `quote_request_answers` ADD CONSTRAINT `quote_request_answers_quote_request_id_fkey` FOREIGN KEY (`quote_request_id`) REFERENCES `quote_requests`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `quote_request_answers` ADD CONSTRAINT `quote_request_answers_field_id_fkey` FOREIGN KEY (`field_id`) REFERENCES `service_custom_fields`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `quote_messages` ADD CONSTRAINT `quote_messages_quote_request_id_fkey` FOREIGN KEY (`quote_request_id`) REFERENCES `quote_requests`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `quotations` ADD CONSTRAINT `quotations_quote_request_id_fkey` FOREIGN KEY (`quote_request_id`) REFERENCES `quote_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `quotations` ADD CONSTRAINT `quotations_current_revision_id_fkey` FOREIGN KEY (`current_revision_id`) REFERENCES `quotation_revisions`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `quotation_revisions` ADD CONSTRAINT `quotation_revisions_quotation_id_fkey` FOREIGN KEY (`quotation_id`) REFERENCES `quotations`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `quotation_items` ADD CONSTRAINT `quotation_items_revision_id_fkey` FOREIGN KEY (`revision_id`) REFERENCES `quotation_revisions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `quotation_status_history` ADD CONSTRAINT `quotation_status_history_quote_request_id_fkey` FOREIGN KEY (`quote_request_id`) REFERENCES `quote_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_requests` ADD CONSTRAINT `service_requests_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_requests` ADD CONSTRAINT `service_requests_pincode_id_fkey` FOREIGN KEY (`pincode_id`) REFERENCES `pincodes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_requests` ADD CONSTRAINT `service_requests_quote_request_id_fkey` FOREIGN KEY (`quote_request_id`) REFERENCES `quote_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_requests` ADD CONSTRAINT `service_requests_quotation_id_fkey` FOREIGN KEY (`quotation_id`) REFERENCES `quotations`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_request_items` ADD CONSTRAINT `service_request_items_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_request_addons` ADD CONSTRAINT `service_request_addons_service_request_item_id_fkey` FOREIGN KEY (`service_request_item_id`) REFERENCES `service_request_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_request_status_history` ADD CONSTRAINT `service_request_status_history_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `employees` ADD CONSTRAINT `employees_system_user_id_fkey` FOREIGN KEY (`system_user_id`) REFERENCES `system_users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `employees` ADD CONSTRAINT `employees_city_id_fkey` FOREIGN KEY (`city_id`) REFERENCES `cities`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `employees` ADD CONSTRAINT `employees_pincode_id_fkey` FOREIGN KEY (`pincode_id`) REFERENCES `pincodes`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `employee_skills` ADD CONSTRAINT `employee_skills_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `employees`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `employee_skills` ADD CONSTRAINT `employee_skills_skill_id_fkey` FOREIGN KEY (`skill_id`) REFERENCES `skills`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `employee_services` ADD CONSTRAINT `employee_services_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `employees`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `employee_services` ADD CONSTRAINT `employee_services_service_id_fkey` FOREIGN KEY (`service_id`) REFERENCES `services`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_request_assignments` ADD CONSTRAINT `service_request_assignments_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_request_assignments` ADD CONSTRAINT `service_request_assignments_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `employees`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_photos` ADD CONSTRAINT `service_photos_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `service_notes` ADD CONSTRAINT `service_notes_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `additional_work_requests` ADD CONSTRAINT `additional_work_requests_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `additional_work_items` ADD CONSTRAINT `additional_work_items_additional_work_request_id_fkey` FOREIGN KEY (`additional_work_request_id`) REFERENCES `additional_work_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `additional_work_approvals` ADD CONSTRAINT `additional_work_approvals_additional_work_request_id_fkey` FOREIGN KEY (`additional_work_request_id`) REFERENCES `additional_work_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `payments_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `payments_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payment_transactions` ADD CONSTRAINT `payment_transactions_payment_id_fkey` FOREIGN KEY (`payment_id`) REFERENCES `payments`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `refunds` ADD CONSTRAINT `refunds_payment_id_fkey` FOREIGN KEY (`payment_id`) REFERENCES `payments`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `system_users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
