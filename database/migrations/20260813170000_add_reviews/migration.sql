-- CreateTable
CREATE TABLE `reviews` (
    `id` VARCHAR(30) NOT NULL,
    `service_request_id` VARCHAR(30) NOT NULL,
    `customer_id` VARCHAR(30) NOT NULL,
    `overall_rating` INTEGER NOT NULL,
    `professionalism_rating` INTEGER NULL,
    `quality_rating` INTEGER NULL,
    `punctuality_rating` INTEGER NULL,
    `review_text` VARCHAR(2000) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `reviews_service_request_id_key`(`service_request_id`),
    INDEX `reviews_customer_id_created_at_idx`(`customer_id`, `created_at`),
    CONSTRAINT `reviews_overall_rating_check` CHECK (`overall_rating` BETWEEN 1 AND 5),
    CONSTRAINT `reviews_professionalism_rating_check` CHECK (`professionalism_rating` IS NULL OR `professionalism_rating` BETWEEN 1 AND 5),
    CONSTRAINT `reviews_quality_rating_check` CHECK (`quality_rating` IS NULL OR `quality_rating` BETWEEN 1 AND 5),
    CONSTRAINT `reviews_punctuality_rating_check` CHECK (`punctuality_rating` IS NULL OR `punctuality_rating` BETWEEN 1 AND 5),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `reviews` ADD CONSTRAINT `reviews_service_request_id_fkey` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reviews` ADD CONSTRAINT `reviews_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
