import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_home_page_film_caption_align" AS ENUM ('center', 'start', 'end');
    CREATE TYPE "public"."enum_home_page_film_caption_size" AS ENUM ('small', 'medium', 'large');
    CREATE TYPE "public"."enum_home_page_film_first_caption_align" AS ENUM ('center', 'start', 'end');
    CREATE TYPE "public"."enum_home_page_film_first_caption_size" AS ENUM ('small', 'medium', 'large');
    CREATE TYPE "public"."enum_home_page_film_second_caption_align" AS ENUM ('center', 'start', 'end');
    CREATE TYPE "public"."enum_home_page_film_second_caption_size" AS ENUM ('small', 'medium', 'large');
    ALTER TABLE "home_page"
      ADD COLUMN "film_caption" varchar,
      ADD COLUMN "film_caption_enabled" boolean DEFAULT true,
      ADD COLUMN "film_caption_align" "public"."enum_home_page_film_caption_align" DEFAULT 'center',
      ADD COLUMN "film_caption_size" "public"."enum_home_page_film_caption_size" DEFAULT 'medium',
      ADD COLUMN "film_vignette" numeric DEFAULT 16,
      ADD COLUMN "film_first_caption" varchar,
      ADD COLUMN "film_first_caption_enabled" boolean DEFAULT true,
      ADD COLUMN "film_first_caption_align" "public"."enum_home_page_film_first_caption_align" DEFAULT 'center',
      ADD COLUMN "film_first_caption_size" "public"."enum_home_page_film_first_caption_size" DEFAULT 'medium',
      ADD COLUMN "film_first_vignette" numeric DEFAULT 16,
      ADD COLUMN "film_second_caption" varchar,
      ADD COLUMN "film_second_caption_enabled" boolean DEFAULT true,
      ADD COLUMN "film_second_caption_align" "public"."enum_home_page_film_second_caption_align" DEFAULT 'center',
      ADD COLUMN "film_second_caption_size" "public"."enum_home_page_film_second_caption_size" DEFAULT 'medium',
      ADD COLUMN "film_second_vignette" numeric DEFAULT 16;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "home_page"
      DROP COLUMN "film_caption",
      DROP COLUMN "film_caption_enabled",
      DROP COLUMN "film_caption_align",
      DROP COLUMN "film_caption_size",
      DROP COLUMN "film_vignette",
      DROP COLUMN "film_first_caption",
      DROP COLUMN "film_first_caption_enabled",
      DROP COLUMN "film_first_caption_align",
      DROP COLUMN "film_first_caption_size",
      DROP COLUMN "film_first_vignette",
      DROP COLUMN "film_second_caption",
      DROP COLUMN "film_second_caption_enabled",
      DROP COLUMN "film_second_caption_align",
      DROP COLUMN "film_second_caption_size",
      DROP COLUMN "film_second_vignette";
    DROP TYPE "public"."enum_home_page_film_caption_align";
    DROP TYPE "public"."enum_home_page_film_caption_size";
    DROP TYPE "public"."enum_home_page_film_first_caption_align";
    DROP TYPE "public"."enum_home_page_film_first_caption_size";
    DROP TYPE "public"."enum_home_page_film_second_caption_align";
    DROP TYPE "public"."enum_home_page_film_second_caption_size";
  `)
}
