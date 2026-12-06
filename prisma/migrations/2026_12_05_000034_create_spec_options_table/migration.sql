-- Migration: create_spec_options_table

-- CreateTable
CREATE TABLE `spec_options` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `spec_id` BIGINT UNSIGNED NOT NULL,
    `value` VARCHAR(255) NOT NULL,
    `sort_order` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `spec_options_spec_id_index`(`spec_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `spec_options` ADD CONSTRAINT `spec_options_spec_id_foreign` FOREIGN KEY (`spec_id`) REFERENCES `specs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
