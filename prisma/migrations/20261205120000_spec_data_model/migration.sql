-- Perėjimas prie projektavimo dokumento duomenų modelio (3NF).
-- Moves to the data model from the system architecture document and carries
-- existing users, products and diary entries over (NF13: no data loss on upgrade).

BEGIN;

-- CreateTable
CREATE TABLE "roles" (
    "role_id" SERIAL NOT NULL,
    "name" VARCHAR(30) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("role_id")
);

-- CreateTable
CREATE TABLE "users" (
    "user_id" SERIAL NOT NULL,
    "email" VARCHAR(100) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "role_id" INTEGER NOT NULL,
    "failed_attempts" SMALLINT NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMP(3),
    "registered_at" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "settings" (
    "settings_id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "carb_unit_size" SMALLINT NOT NULL DEFAULT 12,
    "daily_goal" DECIMAL(5,1),

    CONSTRAINT "settings_pkey" PRIMARY KEY ("settings_id")
);

-- CreateTable
CREATE TABLE "sources" (
    "source_id" SERIAL NOT NULL,
    "name" VARCHAR(30) NOT NULL,

    CONSTRAINT "sources_pkey" PRIMARY KEY ("source_id")
);

-- CreateTable
CREATE TABLE "products" (
    "product_id" SERIAL NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "carbs_100g" DECIMAL(4,1) NOT NULL,
    "source_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("product_id")
);

-- CreateTable
CREATE TABLE "barcodes" (
    "barcode_id" SERIAL NOT NULL,
    "code" VARCHAR(13) NOT NULL,
    "product_id" INTEGER NOT NULL,

    CONSTRAINT "barcodes_pkey" PRIMARY KEY ("barcode_id")
);

-- CreateTable
CREATE TABLE "meals" (
    "meal_id" INTEGER NOT NULL,
    "name" VARCHAR(20) NOT NULL,

    CONSTRAINT "meals_pkey" PRIMARY KEY ("meal_id")
);

-- CreateTable
CREATE TABLE "diary_entries" (
    "entry_id" SERIAL NOT NULL,
    "product_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "meal_id" INTEGER NOT NULL,
    "entry_date" DATE NOT NULL,
    "amount_g" DECIMAL(6,1) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "diary_entries_pkey" PRIMARY KEY ("entry_id")
);

-- CreateTable
CREATE TABLE "system_settings" (
    "setting_id" SERIAL NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "value" VARCHAR(100) NOT NULL,

    CONSTRAINT "system_settings_pkey" PRIMARY KEY ("setting_id")
);

-- CreateTable
CREATE TABLE "backups" (
    "backup_id" SERIAL NOT NULL,
    "admin_id" INTEGER,
    "file_name" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "backups_pkey" PRIMARY KEY ("backup_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "roles"("name");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "settings_user_id_key" ON "settings"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "sources_name_key" ON "sources"("name");

-- CreateIndex
CREATE INDEX "products_name_idx" ON "products"("name");

-- CreateIndex
CREATE UNIQUE INDEX "barcodes_code_key" ON "barcodes"("code");

-- CreateIndex
CREATE UNIQUE INDEX "meals_name_key" ON "meals"("name");

-- CreateIndex
CREATE INDEX "diary_entries_user_id_entry_date_idx" ON "diary_entries"("user_id", "entry_date");

-- CreateIndex
CREATE UNIQUE INDEX "system_settings_name_key" ON "system_settings"("name");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("role_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "settings" ADD CONSTRAINT "settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "sources"("source_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "barcodes" ADD CONSTRAINT "barcodes_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("product_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_entries_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("product_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_entries_meal_id_fkey" FOREIGN KEY ("meal_id") REFERENCES "meals"("meal_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "backups" ADD CONSTRAINT "backups_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "users"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;


-- CHECK constraints from the design document
ALTER TABLE "settings" ADD CONSTRAINT "settings_carb_unit_size_check" CHECK ("carb_unit_size" IN (10, 12));
ALTER TABLE "settings" ADD CONSTRAINT "settings_daily_goal_check" CHECK ("daily_goal" > 0);
ALTER TABLE "products" ADD CONSTRAINT "products_carbs_100g_check" CHECK ("carbs_100g" BETWEEN 0 AND 100);
ALTER TABLE "barcodes" ADD CONSTRAINT "barcodes_code_check" CHECK ("code" ~ '^[0-9]{8}([0-9]{5})?$');
ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_entries_amount_g_check" CHECK ("amount_g" > 0);

-- Lookup tables
INSERT INTO "roles" ("role_id", "name") VALUES (1, 'vartotojas'), (2, 'administratorius');
SELECT setval(pg_get_serial_sequence('roles', 'role_id'), 2);
INSERT INTO "sources" ("source_id", "name") VALUES (1, 'Open Food Facts'), (2, 'Rankinis įvedimas');
SELECT setval(pg_get_serial_sequence('sources', 'source_id'), 2);
INSERT INTO "meals" ("meal_id", "name") VALUES (1, 'Pusryčiai'), (2, 'Pietūs'), (3, 'Vakarienė'), (4, 'Užkandis');
INSERT INTO "system_settings" ("name", "value") VALUES ('registration_enabled', 'true');

-- ---------------------------------------------------------------------------
-- Carry over data from the old "User" / "Product" / "Entry" tables
-- ---------------------------------------------------------------------------
ALTER TABLE "users" ADD COLUMN "legacy_id" TEXT;
ALTER TABLE "products" ADD COLUMN "legacy_id" TEXT;

-- The earliest account becomes the administrator. Emails are stored lower-case, as the login
-- form normalizes them. If old accounts differ only by case, the one already in lower case (or
-- else the oldest) gets the normalized address and the others keep theirs as typed.
INSERT INTO "users" ("email", "password_hash", "role_id", "registered_at", "legacy_id")
SELECT LEFT(CASE WHEN ROW_NUMBER() OVER (PARTITION BY lower(btrim(u."email"))
                                         ORDER BY (u."email" = lower(btrim(u."email"))) DESC, u."createdAt") = 1
                 THEN lower(btrim(u."email")) ELSE u."email" END, 100),
       u."password",
       CASE WHEN ROW_NUMBER() OVER (ORDER BY u."createdAt") = 1 THEN 2 ELSE 1 END,
       (u."createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Vilnius')::date,
       u."id"
FROM "User" u
ORDER BY u."createdAt";

INSERT INTO "settings" ("user_id") SELECT "user_id" FROM "users";

-- Products from the catalogue
INSERT INTO "products" ("name", "carbs_100g", "source_id", "created_by", "updated_at", "legacy_id")
SELECT LEFT(p."name", 150),
       LEAST(GREATEST(ROUND(p."carbsPer100"::numeric, 1), 0), 100),
       CASE WHEN p."source" = 'openfoodfacts' THEN 1 ELSE 2 END,
       CASE WHEN p."source" = 'openfoodfacts' THEN NULL ELSE nu."user_id" END,
       p."createdAt",
       p."id"
FROM "Product" p
LEFT JOIN "users" nu ON nu."legacy_id" = p."userId";

-- Barcodes (UPC-A 12 digits is stored as EAN-13 with a leading zero)
INSERT INTO "barcodes" ("code", "product_id")
SELECT CASE WHEN p."barcode" ~ '^[0-9]{12}$' THEN '0' || p."barcode" ELSE p."barcode" END, np."product_id"
FROM "Product" p
JOIN "products" np ON np."legacy_id" = p."id"
WHERE p."barcode" ~ '^([0-9]{8}|[0-9]{12}|[0-9]{13})$'
ON CONFLICT ("code") DO NOTHING;

-- Old free-text entries without a product become the user's own manual products
INSERT INTO "products" ("name", "carbs_100g", "source_id", "created_by", "updated_at", "legacy_id")
SELECT LEFT(e."customName", 150),
       LEAST(GREATEST(ROUND(e."customCarbsPer100"::numeric, 1), 0), 100),
       2, nu."user_id", e."loggedAt", 'entry:' || e."id"
FROM "Entry" e
JOIN "users" nu ON nu."legacy_id" = e."userId"
WHERE e."productId" IS NULL AND e."customName" IS NOT NULL AND e."customCarbsPer100" IS NOT NULL;

INSERT INTO "diary_entries" ("product_id", "user_id", "meal_id", "entry_date", "amount_g", "created_at")
SELECT np."product_id", nu."user_id",
       CASE lower(coalesce(e."mealType", ''))
            WHEN 'breakfast' THEN 1 WHEN 'pusryčiai' THEN 1
            WHEN 'lunch' THEN 2 WHEN 'pietūs' THEN 2
            WHEN 'dinner' THEN 3 WHEN 'vakarienė' THEN 3
            ELSE 4 END,
       (e."loggedAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Vilnius')::date,
       LEAST(ROUND(e."amountGrams"::numeric, 1), 99999.9),
       e."loggedAt"
FROM "Entry" e
JOIN "users" nu ON nu."legacy_id" = e."userId"
JOIN "products" np ON np."legacy_id" = coalesce(e."productId", 'entry:' || e."id")
WHERE ROUND(e."amountGrams"::numeric, 1) > 0;

ALTER TABLE "users" DROP COLUMN "legacy_id";
ALTER TABLE "products" DROP COLUMN "legacy_id";

-- Drop the old tables
DROP TABLE "Entry";
DROP TABLE "Product";
DROP TABLE "User";

COMMIT;
