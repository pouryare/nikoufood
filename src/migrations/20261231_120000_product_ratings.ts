import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "enum_product_ratings_status" AS ENUM ('pending', 'approved', 'rejected');
    CREATE TABLE "product_ratings" (
      "id" serial PRIMARY KEY NOT NULL,
      "product_id" integer NOT NULL REFERENCES "products"("id") ON DELETE cascade,
      "reviewer" varchar NOT NULL,
      "stars" numeric NOT NULL CHECK ("stars" BETWEEN 1 AND 5 AND "stars" = trunc("stars")),
      "comment" varchar,
      "status" "enum_product_ratings_status" DEFAULT 'pending' NOT NULL,
      "ip_hash" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE INDEX "product_ratings_product_idx" ON "product_ratings" ("product_id");
    CREATE INDEX "product_ratings_status_idx" ON "product_ratings" ("status");
    CREATE INDEX "product_ratings_ip_hash_idx" ON "product_ratings" ("ip_hash");
    CREATE INDEX "product_ratings_updated_at_idx" ON "product_ratings" ("updated_at");
    CREATE INDEX "product_ratings_created_at_idx" ON "product_ratings" ("created_at");
    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "product_ratings_id" integer REFERENCES "product_ratings"("id") ON DELETE cascade;
    CREATE INDEX "payload_locked_documents_rels_product_ratings_id_idx" ON "payload_locked_documents_rels" ("product_ratings_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "product_ratings_id";
    DROP TABLE "product_ratings";
    DROP TYPE "enum_product_ratings_status";
  `)
}
