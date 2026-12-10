import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds the continuous-journey switches to the travelling-butter group (v0.2.30):
//  - home_page.butter_continuous_journey (bool, default true): one butter from hero to intro
//  - home_page.butter_overlap_mode ('gutter'|'emptyOnly'|'behind'|'ghost', default 'gutter')
//  - home_page.butter_gap_mode ('overlay'|'heroOnly'|'thread', default 'overlay')
//  - home_page.butter_curl_journey ('morphToPat'|'off', default 'morphToPat')
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_page" ADD COLUMN IF NOT EXISTS "butter_continuous_journey" boolean NOT NULL DEFAULT true;
  `)
  await db.execute(sql`
   ALTER TABLE "home_page" ADD COLUMN IF NOT EXISTS "butter_overlap_mode" varchar NOT NULL DEFAULT 'gutter';
  `)
  await db.execute(sql`
   ALTER TABLE "home_page" ADD COLUMN IF NOT EXISTS "butter_gap_mode" varchar NOT NULL DEFAULT 'overlay';
  `)
  await db.execute(sql`
   ALTER TABLE "home_page" ADD COLUMN IF NOT EXISTS "butter_curl_journey" varchar NOT NULL DEFAULT 'morphToPat';
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_page" DROP COLUMN IF EXISTS "butter_curl_journey";
  `)
  await db.execute(sql`
   ALTER TABLE "home_page" DROP COLUMN IF EXISTS "butter_gap_mode";
  `)
  await db.execute(sql`
   ALTER TABLE "home_page" DROP COLUMN IF EXISTS "butter_overlap_mode";
  `)
  await db.execute(sql`
   ALTER TABLE "home_page" DROP COLUMN IF EXISTS "butter_continuous_journey";
  `)
}
