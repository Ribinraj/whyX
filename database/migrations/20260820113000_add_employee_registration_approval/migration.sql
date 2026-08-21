ALTER TABLE `employees`
  ADD COLUMN `approval_status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'APPROVED',
  ADD COLUMN `approval_requested_at` DATETIME(3) NULL,
  ADD COLUMN `approved_at` DATETIME(3) NULL,
  ADD COLUMN `approved_by_user_id` VARCHAR(30) NULL,
  ADD COLUMN `rejected_at` DATETIME(3) NULL,
  ADD COLUMN `rejected_by_user_id` VARCHAR(30) NULL,
  ADD COLUMN `approval_note` VARCHAR(1000) NULL;

CREATE INDEX `employees_approval_status_created_at_idx` ON `employees`(`approval_status`, `created_at`);
