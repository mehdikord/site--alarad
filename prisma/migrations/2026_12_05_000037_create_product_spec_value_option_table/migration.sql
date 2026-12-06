-- Migration: create_product_spec_value_option_table

-- CreateTable
CREATE TABLE `product_spec_value_option` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `product_spec_value_id` BIGINT UNSIGNED NOT NULL,
    `spec_option_id` BIGINT UNSIGNED NOT NULL,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `product_spec_value_option_spec_option_id_index`(`spec_option_id`),
    UNIQUE INDEX `product_spec_value_option_value_id_option_id_unique`(`product_spec_value_id`, `spec_option_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `product_spec_value_option` ADD CONSTRAINT `product_spec_value_option_product_spec_value_id_foreign` FOREIGN KEY (`product_spec_value_id`) REFERENCES `product_spec_values`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_spec_value_option` ADD CONSTRAINT `product_spec_value_option_spec_option_id_foreign` FOREIGN KEY (`spec_option_id`) REFERENCES `spec_options`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
