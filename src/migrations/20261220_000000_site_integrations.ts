import { sql, type MigrateUpArgs, type MigrateDownArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "site_settings"
      ADD COLUMN IF NOT EXISTS "integrations_google_verification" varchar,
      ADD COLUMN IF NOT EXISTS "integrations_bing_verification" varchar,
      ADD COLUMN IF NOT EXISTS "integrations_yandex_verification" varchar,
      ADD COLUMN IF NOT EXISTS "integrations_pinterest_verification" varchar,
      ADD COLUMN IF NOT EXISTS "integrations_google_analytics" varchar,
      ADD COLUMN IF NOT EXISTS "integrations_google_tag_manager" varchar,
      ADD COLUMN IF NOT EXISTS "integrations_microsoft_clarity" varchar,
      ADD COLUMN IF NOT EXISTS "integrations_analytics_enabled" boolean DEFAULT false,
      ADD COLUMN IF NOT EXISTS "integrations_require_consent" boolean DEFAULT true;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "site_settings"
      DROP COLUMN IF EXISTS "integrations_google_verification",
      DROP COLUMN IF EXISTS "integrations_bing_verification",
      DROP COLUMN IF EXISTS "integrations_yandex_verification",
      DROP COLUMN IF EXISTS "integrations_pinterest_verification",
      DROP COLUMN IF EXISTS "integrations_google_analytics",
      DROP COLUMN IF EXISTS "integrations_google_tag_manager",
      DROP COLUMN IF EXISTS "integrations_microsoft_clarity",
      DROP COLUMN IF EXISTS "integrations_analytics_enabled",
      DROP COLUMN IF EXISTS "integrations_require_consent";
  `)
}
