-- CreateTable
CREATE TABLE `media_assets` (
    `id` VARCHAR(30) NOT NULL,
    `storage_key` VARCHAR(500) NOT NULL,
    `purpose` ENUM('QUOTE', 'SERVICE_BEFORE', 'SERVICE_DURING', 'SERVICE_AFTER', 'CATEGORY', 'SERVICE', 'DOCUMENT', 'EMPLOYEE') NOT NULL,
    `media_type` ENUM('IMAGE', 'DOCUMENT') NOT NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `extension` VARCHAR(10) NOT NULL,
    `size_bytes` INTEGER NOT NULL,
    `checksum_sha256` CHAR(64) NOT NULL,
    `uploader_type` ENUM('CUSTOMER', 'SYSTEM_USER') NOT NULL,
    `uploader_id` VARCHAR(30) NOT NULL,
    `claimed_by_type` ENUM('SERVICE_PHOTO', 'QUOTE_REQUEST') NULL,
    `claimed_by_id` VARCHAR(30) NULL,
    `claimed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `media_assets_storage_key_key`(`storage_key`),
    INDEX `media_assets_uploader_type_uploader_id_purpose_claimed_at_idx`(`uploader_type`, `uploader_id`, `purpose`, `claimed_at`),
    INDEX `media_assets_claimed_by_type_claimed_by_id_idx`(`claimed_by_type`, `claimed_by_id`),
    CONSTRAINT `media_assets_claim_consistency_check` CHECK ((`claimed_at` IS NULL AND `claimed_by_type` IS NULL AND `claimed_by_id` IS NULL) OR (`claimed_at` IS NOT NULL AND `claimed_by_type` IS NOT NULL AND `claimed_by_id` IS NOT NULL)),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
