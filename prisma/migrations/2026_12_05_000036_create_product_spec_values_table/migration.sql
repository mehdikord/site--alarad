-- Migration: create_product_spec_values_table

-- CreateTable
CREATE TABLE `product_spec_values` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `product_id` BIGINT UNSIGNED NOT NULL,
    `spec_id` BIGINT UNSIGNED NOT NULL,
    `value_text` TEXT NULL,
    `value_number` DECIMAL(15, 3) NULL,
    `value_boolean` BOOLEAN NULL,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `product_spec_values_spec_id_index`(`spec_id`),
    UNIQUE INDEX `product_spec_values_product_id_spec_id_unique`(`product_id`, `spec_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `product_spec_values` ADD CONSTRAINT `product_spec_values_product_id_foreign` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_spec_values` ADD CONSTRAINT `product_spec_values_spec_id_foreign` FOREIGN KEY (`spec_id`) REFERENCES `specs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
