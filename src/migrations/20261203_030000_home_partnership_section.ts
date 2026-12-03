import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds the home-page «همکاری و نمایندگی» section head (v0.2.20):
//  - home_page.partnership_enabled / partnership_eyebrow / partnership_title / partnership_text
// The section body itself reuses the existing partnership-page / representation-page globals.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_page" ADD COLUMN IF NOT EXISTS "partnership_enabled" boolean DEFAULT true;
   ALTER TABLE "home_page" ADD COLUMN IF NOT EXISTS "partnership_eyebrow" varchar;
   ALTER TABLE "home_page" ADD COLUMN IF NOT EXISTS "partnership_title" varchar;
   ALTER TABLE "home_page" ADD COLUMN IF NOT EXISTS "partnership_text" varchar;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_page" DROP COLUMN IF EXISTS "partnership_text";
   ALTER TABLE "home_page" DROP COLUMN IF EXISTS "partnership_title";
   ALTER TABLE "home_page" DROP COLUMN IF EXISTS "partnership_eyebrow";
   ALTER TABLE "home_page" DROP COLUMN IF EXISTS "partnership_enabled";
  `)
}