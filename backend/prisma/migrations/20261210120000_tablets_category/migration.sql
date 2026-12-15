-- The Tablets category, for tablets in the store's product sheet.
INSERT INTO "Category" ("id", "name", "slug")
SELECT gen_random_uuid()::text, 'Tablets', 'tablets'
WHERE NOT EXISTS (SELECT 1 FROM "Category" WHERE "slug" = 'tablets');
