import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds the hero butter shape switch (v0.2.28):
//  - home_page.hero_butter_variant ('curl' | 'pat'), default 'curl' (today's hero).
// 'pat' shows the travelling pat as the big 3D butter; it melts/drips and hands
// the journey over to the small traveller below as the visitor scrolls.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_page" ADD COLUMN IF NOT EXISTS "hero_butter_variant" varchar NOT NULL DEFAULT 'curl';
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_page" DROP COLUMN IF EXISTS "hero_butter_variant";
  `)
}
