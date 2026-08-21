ALTER TABLE `reviews`
  ADD COLUMN `rejected_at` DATETIME(3) NULL,
  ADD COLUMN `rejected_by_user_id` VARCHAR(30) NULL,
  ADD COLUMN `moderation_note` VARCHAR(1000) NULL;

CREATE INDEX `reviews_rejected_by_user_id_idx` ON `reviews`(`rejected_by_user_id`);

ALTER TABLE `reviews`
  ADD CONSTRAINT `reviews_rejected_by_user_id_fkey`
  FOREIGN KEY (`rejected_by_user_id`) REFERENCES `system_users`(`id`)
  ON DELETE SET NULL ON UPDATE CASCADE;
