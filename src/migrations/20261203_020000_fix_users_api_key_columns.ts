import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The previous migration (20261203_010000_users_api_key) guessed the column name
// `enable_api_key`, but Payload's postgres adapter actually generates `enable_a_p_i_key`
// (it does not collapse the API acronym), plus `api_key` and `api_key_index`.
// This migration adds the correctly-named columns the admin query expects.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "enable_a_p_i_key" boolean DEFAULT false;
   ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "api_key" varchar;
   ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "api_key_index" varchar;
   CREATE UNIQUE INDEX IF NOT EXISTS "users_api_key_idx" ON "users" USING btree ("api_key");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX IF EXISTS "users_api_key_idx";
   ALTER TABLE "users" DROP COLUMN IF EXISTS "api_key_index";
   ALTER TABLE "users" DROP COLUMN IF EXISTS "api_key";
   ALTER TABLE "users" DROP COLUMN IF EXISTS "enable_a_p_i_key";
  `)
}