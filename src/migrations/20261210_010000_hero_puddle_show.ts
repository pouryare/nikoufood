import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds the puddle visibility switch to the hero group (default hidden, opt-in):
//  - home_page.hero_puddle_show (bool, default false): melted puddle under the 3D butter
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_page" ADD COLUMN IF NOT EXISTS "hero_puddle_show" boolean NOT NULL DEFAULT false;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_page" DROP COLUMN IF EXISTS "hero_puddle_show";
  `)
}
