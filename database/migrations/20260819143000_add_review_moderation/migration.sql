ALTER TABLE `reviews`
  ADD COLUMN `approved` BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN `approved_at` DATETIME(3) NULL,
  ADD COLUMN `approved_by_user_id` VARCHAR(30) NULL;

CREATE INDEX `reviews_approved_created_at_idx` ON `reviews`(`approved`, `created_at`);
CREATE INDEX `reviews_approved_by_user_id_idx` ON `reviews`(`approved_by_user_id`);

ALTER TABLE `reviews`
  ADD CONSTRAINT `reviews_approved_by_user_id_fkey`
  FOREIGN KEY (`approved_by_user_id`) REFERENCES `system_users`(`id`)
  ON DELETE SET NULL ON UPDATE CASCADE;
