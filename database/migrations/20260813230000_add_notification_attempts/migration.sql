-- CreateTable
CREATE TABLE `notification_attempts` (
    `id` VARCHAR(30) NOT NULL,
    `notification_id` VARCHAR(30) NOT NULL,
    `attempt_number` INTEGER NOT NULL,
    `provider` VARCHAR(80) NOT NULL,
    `status` ENUM('QUEUED', 'SENT', 'FAILED', 'READ') NOT NULL DEFAULT 'QUEUED',
    `provider_message_id` VARCHAR(191) NULL,
    `error` TEXT NULL,
    `metadata` JSON NULL,
    `attempted_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `completed_at` DATETIME(3) NULL,

    UNIQUE INDEX `notification_attempts_notification_id_attempt_number_key`(`notification_id`, `attempt_number`),
    INDEX `notification_attempts_status_attempted_at_idx`(`status`, `attempted_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `notification_attempts` ADD CONSTRAINT `notification_attempts_notification_id_fkey` FOREIGN KEY (`notification_id`) REFERENCES `notifications`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
