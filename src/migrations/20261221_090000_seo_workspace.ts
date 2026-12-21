import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE 'seoPageAudit' BEFORE 'schedulePublish';
    ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE 'seoPageAudit' BEFORE 'schedulePublish';
    CREATE TABLE "seo_pages_faq" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "question" varchar NOT NULL,
      "answer" varchar NOT NULL
    );

    CREATE TABLE "seo_pages_sources" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "label" varchar NOT NULL,
      "url" varchar NOT NULL
    );

    CREATE TABLE "seo_pages_related_pages" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "path" varchar NOT NULL,
      "label" varchar NOT NULL
    );

    CREATE TABLE "seo_pages" (
      "id" serial PRIMARY KEY NOT NULL,
      "path" varchar NOT NULL,
      "keyword" varchar,
      "cluster" varchar,
      "primary_target" boolean,
      "title" varchar,
      "description" varchar,
      "share_image_id" integer,
      "canonical" varchar,
      "no_index" boolean,
      "author_name" varchar,
      "reviewer_name" varchar,
      "reviewed_at" timestamp(3) with time zone,
      "review_due_at" timestamp(3) with time zone,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE "seo_redirects" (
      "id" serial PRIMARY KEY NOT NULL,
      "from" varchar NOT NULL,
      "to" varchar NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE "seo_audits" (
      "id" serial PRIMARY KEY NOT NULL,
      "path" varchar NOT NULL,
      "health" varchar,
      "result" jsonb,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "seo_pages_id" integer;
    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "seo_redirects_id" integer;
    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "seo_audits_id" integer;
    ALTER TABLE "seo_pages_faq" ADD CONSTRAINT "seo_pages_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."seo_pages"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "seo_pages_sources" ADD CONSTRAINT "seo_pages_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."seo_pages"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "seo_pages_related_pages" ADD CONSTRAINT "seo_pages_related_pages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."seo_pages"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "seo_pages" ADD CONSTRAINT "seo_pages_share_image_id_media_id_fk" FOREIGN KEY ("share_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
    CREATE INDEX "seo_pages_faq_order_idx" ON "seo_pages_faq" USING btree ("_order");
    CREATE INDEX "seo_pages_faq_parent_id_idx" ON "seo_pages_faq" USING btree ("_parent_id");
    CREATE INDEX "seo_pages_sources_order_idx" ON "seo_pages_sources" USING btree ("_order");
    CREATE INDEX "seo_pages_sources_parent_id_idx" ON "seo_pages_sources" USING btree ("_parent_id");
    CREATE INDEX "seo_pages_related_pages_order_idx" ON "seo_pages_related_pages" USING btree ("_order");
    CREATE INDEX "seo_pages_related_pages_parent_id_idx" ON "seo_pages_related_pages" USING btree ("_parent_id");
    CREATE UNIQUE INDEX "seo_pages_path_idx" ON "seo_pages" USING btree ("path");
    CREATE INDEX "seo_pages_cluster_idx" ON "seo_pages" USING btree ("cluster");
    CREATE INDEX "seo_pages_share_image_idx" ON "seo_pages" USING btree ("share_image_id");
    CREATE INDEX "seo_pages_updated_at_idx" ON "seo_pages" USING btree ("updated_at");
    CREATE INDEX "seo_pages_created_at_idx" ON "seo_pages" USING btree ("created_at");
    CREATE UNIQUE INDEX "seo_redirects_from_idx" ON "seo_redirects" USING btree ("from");
    CREATE INDEX "seo_redirects_updated_at_idx" ON "seo_redirects" USING btree ("updated_at");
    CREATE INDEX "seo_redirects_created_at_idx" ON "seo_redirects" USING btree ("created_at");
    CREATE UNIQUE INDEX "seo_audits_path_idx" ON "seo_audits" USING btree ("path");
    CREATE INDEX "seo_audits_updated_at_idx" ON "seo_audits" USING btree ("updated_at");
    CREATE INDEX "seo_audits_created_at_idx" ON "seo_audits" USING btree ("created_at");
    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_seo_pages_fk" FOREIGN KEY ("seo_pages_id") REFERENCES "public"."seo_pages"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_seo_redirects_fk" FOREIGN KEY ("seo_redirects_id") REFERENCES "public"."seo_redirects"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_seo_audits_fk" FOREIGN KEY ("seo_audits_id") REFERENCES "public"."seo_audits"("id") ON DELETE cascade ON UPDATE no action;
    CREATE INDEX "payload_locked_documents_rels_seo_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("seo_pages_id");
    CREATE INDEX "payload_locked_documents_rels_seo_redirects_id_idx" ON "payload_locked_documents_rels" USING btree ("seo_redirects_id");
    CREATE INDEX "payload_locked_documents_rels_seo_audits_id_idx" ON "payload_locked_documents_rels" USING btree ("seo_audits_id");
    CREATE TABLE seo_daily_metrics (
      day date NOT NULL,
      path varchar(160) NOT NULL,
      metric varchar(12) NOT NULL,
      samples integer NOT NULL,
      total double precision NOT NULL,
      good integer NOT NULL,
      PRIMARY KEY (day, path, metric)
    );
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DELETE FROM payload_jobs WHERE task_slug = 'seoPageAudit';
    DELETE FROM payload_jobs_log WHERE task_slug = 'seoPageAudit';
    ALTER TABLE payload_locked_documents_rels
      DROP COLUMN seo_pages_id, DROP COLUMN seo_redirects_id, DROP COLUMN seo_audits_id;
    DROP TABLE seo_pages_faq, seo_pages_sources, seo_pages_related_pages;
    DROP TABLE seo_pages, seo_redirects, seo_audits, seo_daily_metrics;
  `)
}
