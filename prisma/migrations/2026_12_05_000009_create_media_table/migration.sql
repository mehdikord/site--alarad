-- Migration: create_media_table

-- CreateTable
CREATE TABLE `media` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `folder_id` BIGINT UNSIGNED NULL,
    `admin_id` BIGINT UNSIGNED NULL,
    `disk` VARCHAR(32) NOT NULL DEFAULT 's3',
    `path` VARCHAR(500) NOT NULL,
    `file_name` VARCHAR(255) NOT NULL,
    `original_name` VARCHAR(255) NOT NULL,
    `extension` VARCHAR(16) NOT NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `type` ENUM('image', 'video', 'audio', 'document', 'other') NOT NULL DEFAULT 'image',
    `size` BIGINT UNSIGNED NOT NULL DEFAULT 0,
    `width` INTEGER UNSIGNED NULL,
    `height` INTEGER UNSIGNED NULL,
    `blur_data_url` TEXT NULL,
    `alt` VARCHAR(255) NULL,
    `title` VARCHAR(255) NULL,
    `caption` VARCHAR(1000) NULL,
    `created_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `media_path_unique`(`path`),
    INDEX `media_folder_id_index`(`folder_id`),
    INDEX `media_admin_id_index`(`admin_id`),
    INDEX `media_type_index`(`type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `media` ADD CONSTRAINT `media_folder_id_foreign` FOREIGN KEY (`folder_id`) REFERENCES `media_folders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `media` ADD CONSTRAINT `media_admin_id_foreign` FOREIGN KEY (`admin_id`) REFERENCES `admins`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
