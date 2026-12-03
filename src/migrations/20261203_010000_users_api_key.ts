import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds the columns introduced in v0.2.16 when `auth.useAPIKey` was enabled on the
// `users` collection. Production runs with `push: false`, so without this migration
// the admin (which queries the users table) crashes with a "column does not exist" error.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "enable_api_key" boolean DEFAULT false;
   ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "api_key" varchar;
   CREATE UNIQUE INDEX IF NOT EXISTS "users_api_key_idx" ON "users" USING btree ("api_key");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX IF EXISTS "users_api_key_idx";
   ALTER TABLE "users" DROP COLUMN IF EXISTS "api_key";
   ALTER TABLE "users" DROP COLUMN IF EXISTS "enable_api_key";
  `)
}