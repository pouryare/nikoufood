import { sql, type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "brands"
      ADD COLUMN IF NOT EXISTS "editorial_title" varchar,
      ADD COLUMN IF NOT EXISTS "products_title" varchar,
      ADD COLUMN IF NOT EXISTS "single_serve_caption" varchar,
      ADD COLUMN IF NOT EXISTS "bulk_caption" varchar,
      ADD COLUMN IF NOT EXISTS "purchase_title" varchar;
    ALTER TABLE "products"
      ADD COLUMN IF NOT EXISTS "editorial_title" varchar;
    ALTER TABLE "network_page"
      ADD COLUMN IF NOT EXISTS "tehran_office_text" varchar,
      ADD COLUMN IF NOT EXISTS "tehran_east_text" varchar,
      ADD COLUMN IF NOT EXISTS "tehran_west_text" varchar;
    ALTER TABLE "_brands_v"
      ADD COLUMN IF NOT EXISTS "version_editorial_title" varchar,
      ADD COLUMN IF NOT EXISTS "version_products_title" varchar,
      ADD COLUMN IF NOT EXISTS "version_single_serve_caption" varchar,
      ADD COLUMN IF NOT EXISTS "version_bulk_caption" varchar,
      ADD COLUMN IF NOT EXISTS "version_purchase_title" varchar;
    ALTER TABLE "_products_v"
      ADD COLUMN IF NOT EXISTS "version_editorial_title" varchar;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "brands"
      DROP COLUMN IF EXISTS "editorial_title",
      DROP COLUMN IF EXISTS "products_title",
      DROP COLUMN IF EXISTS "single_serve_caption",
      DROP COLUMN IF EXISTS "bulk_caption",
      DROP COLUMN IF EXISTS "purchase_title";
    ALTER TABLE "products"
      DROP COLUMN IF EXISTS "editorial_title";
    ALTER TABLE "network_page"
      DROP COLUMN IF EXISTS "tehran_office_text",
      DROP COLUMN IF EXISTS "tehran_east_text",
      DROP COLUMN IF EXISTS "tehran_west_text";
    ALTER TABLE "_brands_v"
      DROP COLUMN IF EXISTS "version_editorial_title",
      DROP COLUMN IF EXISTS "version_products_title",
      DROP COLUMN IF EXISTS "version_single_serve_caption",
      DROP COLUMN IF EXISTS "version_bulk_caption",
      DROP COLUMN IF EXISTS "version_purchase_title";
    ALTER TABLE "_products_v"
      DROP COLUMN IF EXISTS "version_editorial_title";
  `)
}
