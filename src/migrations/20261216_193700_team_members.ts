import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-vercel-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE "team_members" (
      "id" serial PRIMARY KEY NOT NULL,
      "name" varchar NOT NULL,
      "position" varchar NOT NULL,
      "biography" jsonb,
      "photograph_id" integer,
      "linkedin_url" varchar,
      "specializations" varchar,
      "display_order" numeric DEFAULT 100 NOT NULL,
      "active" boolean DEFAULT true NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    ALTER TABLE "team_members" ADD CONSTRAINT "team_members_photograph_id_media_id_fk"
      FOREIGN KEY ("photograph_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
    CREATE INDEX "team_members_photograph_idx" ON "team_members" USING btree ("photograph_id");
    CREATE INDEX "team_members_updated_at_idx" ON "team_members" USING btree ("updated_at");
    CREATE INDEX "team_members_created_at_idx" ON "team_members" USING btree ("created_at");
    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "team_members_id" integer;
    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_team_members_fk"
      FOREIGN KEY ("team_members_id") REFERENCES "public"."team_members"("id") ON DELETE cascade ON UPDATE no action;
    CREATE INDEX "payload_locked_documents_rels_team_members_id_idx" ON "payload_locked_documents_rels" USING btree ("team_members_id");
  `)

  // Import the published legacy Team layout (one content block followed by its photo).
  // Do not change or delete the existing Pages or Media records.
  await db.execute(sql`
    WITH legacy AS (
      SELECT b."_order" AS block_order, c."rich_text" AS copy, m."id" AS photo_id,
             c."rich_text" #> '{root,children,0}' AS name_node,
             c."rich_text" #> '{root,children,1}' AS position_node
      FROM "pages" p
      JOIN "pages_blocks_content" b ON b."_parent_id" = p."id" AND b."_path" = 'layout'
      JOIN "pages_blocks_content_columns" c ON c."_parent_id" = b."id"
      JOIN "pages_blocks_media_block" photo ON photo."_parent_id" = p."id"
        AND photo."_path" = b."_path" AND photo."_order" = b."_order" + 1
      LEFT JOIN "media" m ON m."id" = photo."media_id" AND m."mime_type" LIKE 'image/%'
      WHERE p."slug" = 'team' AND p."_status" = 'published'
        AND (SELECT count(*) FROM "pages_blocks_content_columns" c2 WHERE c2."_parent_id" = b."id") = 1
        AND jsonb_typeof(c."rich_text" #> '{root,children}') = 'array'
    ), parsed AS (
      SELECT *,
        (SELECT trim(string_agg(t.node->>'text', '' ORDER BY t.n)) FROM jsonb_array_elements(COALESCE(name_node->'children', '[]'::jsonb)) WITH ORDINALITY t(node,n)) AS member_name,
        (SELECT trim(string_agg(t.node->>'text', '' ORDER BY t.n)) FROM jsonb_array_elements(COALESCE(position_node->'children', '[]'::jsonb)) WITH ORDINALITY t(node,n)) AS member_position,
        (SELECT jsonb_agg(t.node ORDER BY t.n) FROM jsonb_array_elements(copy #> '{root,children}') WITH ORDINALITY t(node,n) WHERE t.n > 2) AS body
      FROM legacy
      WHERE name_node->>'type' = 'heading' AND position_node->>'type' IN ('paragraph', 'heading')
    )
    INSERT INTO "team_members" ("name", "position", "biography", "photograph_id", "display_order", "active")
    SELECT member_name, member_position,
           CASE WHEN body IS NOT NULL THEN jsonb_set(copy, '{root,children}', body) ELSE NULL END,
           photo_id, row_number() OVER (ORDER BY block_order, member_name) * 10, true
    FROM parsed
    WHERE NULLIF(member_name, '') IS NOT NULL AND NULLIF(member_position, '') IS NOT NULL
    ORDER BY block_order, member_name;
  `)
}

// WARNING: rolling this migration down removes all team member records.
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_team_members_fk";
    DROP INDEX "payload_locked_documents_rels_team_members_id_idx";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "team_members_id";
    DROP TABLE "team_members";
  `)
}
