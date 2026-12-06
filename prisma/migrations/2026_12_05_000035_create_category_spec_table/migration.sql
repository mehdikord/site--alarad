-- Migration: create_category_spec_table

-- CreateTable
CREATE TABLE `category_spec` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `category_id` BIGINT UNSIGNED NOT NULL,
    `spec_id` BIGINT UNSIGNED NOT NULL,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `category_spec_spec_id_index`(`spec_id`),
    UNIQUE INDEX `category_spec_category_id_spec_id_unique`(`category_id`, `spec_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `category_spec` ADD CONSTRAINT `category_spec_category_id_foreign` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `category_spec` ADD CONSTRAINT `category_spec_spec_id_foreign` FOREIGN KEY (`spec_id`) REFERENCES `specs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
