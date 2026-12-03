import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds the columns introduced in v0.2.13:
//  - theme.colors_alert  (the red #D62832 accent)
//  - ui_texts.contact_partnership_tab / contact_representation_tab (the /contact tab labels)
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "theme" ADD COLUMN IF NOT EXISTS "colors_alert" varchar DEFAULT '#D62832';
   ALTER TABLE "ui_texts" ADD COLUMN IF NOT EXISTS "contact_partnership_tab" varchar DEFAULT 'همکاری با ما';
   ALTER TABLE "ui_texts" ADD COLUMN IF NOT EXISTS "contact_representation_tab" varchar DEFAULT 'جذب نمایندگی';
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "theme" DROP COLUMN IF EXISTS "colors_alert";
   ALTER TABLE "ui_texts" DROP COLUMN IF EXISTS "contact_partnership_tab";
   ALTER TABLE "ui_texts" DROP COLUMN IF EXISTS "contact_representation_tab";
  `)
}