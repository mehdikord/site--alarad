-- Migration: add_profile_fields_to_users_table

-- AlterTable
ALTER TABLE `users`
    ADD COLUMN `national_code` VARCHAR(10) NULL AFTER `email`,
    ADD COLUMN `birth_date` DATE NULL AFTER `national_code`;
