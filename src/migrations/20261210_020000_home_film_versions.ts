import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_home_page_film_active_version" AS ENUM ('original', 'first', 'second');
    ALTER TABLE "home_page"
      ADD COLUMN "film_active_version" "public"."enum_home_page_film_active_version" DEFAULT 'original',
      ADD COLUMN "film_first_title" varchar,
      ADD COLUMN "film_first_intro" varchar,
      ADD COLUMN "film_first_video_id" integer REFERENCES "public"."media"("id") ON DELETE SET NULL,
      ADD COLUMN "film_first_video_mobile_id" integer REFERENCES "public"."media"("id") ON DELETE SET NULL,
      ADD COLUMN "film_second_title" varchar,
      ADD COLUMN "film_second_intro" varchar,
      ADD COLUMN "film_second_video_id" integer REFERENCES "public"."media"("id") ON DELETE SET NULL,
      ADD COLUMN "film_second_video_mobile_id" integer REFERENCES "public"."media"("id") ON DELETE SET NULL;
    CREATE TABLE "home_page_film_first_chapters" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL REFERENCES "public"."home_page"("id") ON DELETE CASCADE,
      "id" varchar PRIMARY KEY NOT NULL,
      "label" varchar NOT NULL,
      "start_percent" numeric
    );
    CREATE TABLE "home_page_film_second_chapters" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL REFERENCES "public"."home_page"("id") ON DELETE CASCADE,
      "id" varchar PRIMARY KEY NOT NULL,
      "label" varchar NOT NULL,
      "start_percent" numeric
    );
    CREATE INDEX "home_page_film_first_chapters_order_idx" ON "home_page_film_first_chapters" ("_order");
    CREATE INDEX "home_page_film_first_chapters_parent_id_idx" ON "home_page_film_first_chapters" ("_parent_id");
    CREATE INDEX "home_page_film_second_chapters_order_idx" ON "home_page_film_second_chapters" ("_order");
    CREATE INDEX "home_page_film_second_chapters_parent_id_idx" ON "home_page_film_second_chapters" ("_parent_id");
    CREATE INDEX "home_page_film_first_film_first_video_idx" ON "home_page" ("film_first_video_id");
    CREATE INDEX "home_page_film_first_film_first_video_mobile_idx" ON "home_page" ("film_first_video_mobile_id");
    CREATE INDEX "home_page_film_second_film_second_video_idx" ON "home_page" ("film_second_video_id");
    CREATE INDEX "home_page_film_second_film_second_video_mobile_idx" ON "home_page" ("film_second_video_mobile_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE "home_page_film_first_chapters";
    DROP TABLE "home_page_film_second_chapters";
    ALTER TABLE "home_page"
      DROP COLUMN "film_active_version",
      DROP COLUMN "film_first_title",
      DROP COLUMN "film_first_intro",
      DROP COLUMN "film_first_video_id",
      DROP COLUMN "film_first_video_mobile_id",
      DROP COLUMN "film_second_title",
      DROP COLUMN "film_second_intro",
      DROP COLUMN "film_second_video_id",
      DROP COLUMN "film_second_video_mobile_id";
    DROP TYPE "public"."enum_home_page_film_active_version";
  `)
}
