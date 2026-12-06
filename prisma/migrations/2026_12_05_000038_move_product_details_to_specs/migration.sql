-- Migration: move_product_details_to_specs
--
-- The fixed per-product columns material / care / origin become dynamic specs.
-- On a database that already holds products, every non-empty column becomes a
-- text spec (attached to all root categories → inherited by sub-categories) and
-- each product keeps its value. A fresh database gets nothing here; the catalog
-- seeder creates the specs instead.

-- ── specs (only when there is data to carry over) ──
INSERT INTO `specs` (`title`, `description`, `type`, `sort_order`)
SELECT 'جنس / الیاف', 'ترکیب الیاف به درصد، مثلاً «۸۰٪ پنبه، ۲۰٪ پلی‌آمید»', 'text', 1 FROM DUAL
WHERE EXISTS (SELECT 1 FROM `products` WHERE `material` IS NOT NULL AND `material` <> '');

INSERT INTO `specs` (`title`, `description`, `type`, `sort_order`)
SELECT 'نگهداری و شست‌وشو', 'دمای آب، روش خشک کردن و نکات مراقبت', 'text', 2 FROM DUAL
WHERE EXISTS (SELECT 1 FROM `products` WHERE `care` IS NOT NULL AND `care` <> '');

INSERT INTO `specs` (`title`, `description`, `type`, `sort_order`)
SELECT 'محل تولید', NULL, 'text', 3 FROM DUAL
WHERE EXISTS (SELECT 1 FROM `products` WHERE `origin` IS NOT NULL AND `origin` <> '');

-- ── attach them to every root category ──
INSERT INTO `category_spec` (`category_id`, `spec_id`)
SELECT c.`id`, s.`id`
FROM `categories` c
CROSS JOIN `specs` s
WHERE c.`parent_id` IS NULL
  AND s.`title` IN ('جنس / الیاف', 'نگهداری و شست‌وشو', 'محل تولید');

-- ── copy the values ──
INSERT INTO `product_spec_values` (`product_id`, `spec_id`, `value_text`)
SELECT p.`id`, s.`id`, p.`material`
FROM `products` p JOIN `specs` s ON s.`title` = 'جنس / الیاف'
WHERE p.`material` IS NOT NULL AND p.`material` <> '';

INSERT INTO `product_spec_values` (`product_id`, `spec_id`, `value_text`)
SELECT p.`id`, s.`id`, p.`care`
FROM `products` p JOIN `specs` s ON s.`title` = 'نگهداری و شست‌وشو'
WHERE p.`care` IS NOT NULL AND p.`care` <> '';

INSERT INTO `product_spec_values` (`product_id`, `spec_id`, `value_text`)
SELECT p.`id`, s.`id`, p.`origin`
FROM `products` p JOIN `specs` s ON s.`title` = 'محل تولید'
WHERE p.`origin` IS NOT NULL AND p.`origin` <> '';

-- ── drop the fixed columns ──
ALTER TABLE `products` DROP COLUMN `material`,
    DROP COLUMN `care`,
    DROP COLUMN `origin`;
