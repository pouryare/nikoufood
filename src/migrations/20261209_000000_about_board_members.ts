import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds the about-page «هیئت‌مدیره» (board of directors) section:
//  - about_page.board_eyebrow / board_title / board_text (section heading)
//  - about_page_board_members table: one row per member (name, role, bio, photo -> media)
// The list is intentionally unbounded: editors can add any number of members in the CMS.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "about_page" ADD COLUMN IF NOT EXISTS "board_eyebrow" varchar;
   ALTER TABLE "about_page" ADD COLUMN IF NOT EXISTS "board_title" varchar;
   ALTER TABLE "about_page" ADD COLUMN IF NOT EXISTS "board_text" varchar;
   CREATE TABLE IF NOT EXISTS "about_page_board_members" (
   	"_order" integer NOT NULL,
   	"_parent_id" integer NOT NULL,
   	"id" varchar PRIMARY KEY NOT NULL,
   	"name" varchar NOT NULL,
   	"role" varchar,
   	"bio" varchar,
   	"photo_id" integer
   );
   DO $$
   BEGIN
     IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'about_page_board_members_photo_id_media_id_fk') THEN
       ALTER TABLE "about_page_board_members" ADD CONSTRAINT "about_page_board_members_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
     END IF;
     IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'about_page_board_members_parent_id_fk') THEN
       ALTER TABLE "about_page_board_members" ADD CONSTRAINT "about_page_board_members_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about_page"("id") ON DELETE cascade ON UPDATE no action;
     END IF;
   END
   $$;
   CREATE INDEX IF NOT EXISTS "about_page_board_members_order_idx" ON "about_page_board_members" USING btree ("_order");
   CREATE INDEX IF NOT EXISTS "about_page_board_members_parent_id_idx" ON "about_page_board_members" USING btree ("_parent_id");
   CREATE INDEX IF NOT EXISTS "about_page_board_members_photo_idx" ON "about_page_board_members" USING btree ("photo_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE IF EXISTS "about_page_board_members" CASCADE;
   ALTER TABLE "about_page" DROP COLUMN IF EXISTS "board_text";
   ALTER TABLE "about_page" DROP COLUMN IF EXISTS "board_title";
   ALTER TABLE "about_page" DROP COLUMN IF EXISTS "board_eyebrow";
  `)
}
