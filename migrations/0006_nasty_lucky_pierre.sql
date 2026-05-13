CREATE TABLE "ecosystem_resource_facets" (
	"resource_id" uuid NOT NULL,
	"facet_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ecosystem_resource_facets_resource_id_facet_id_pk" PRIMARY KEY("resource_id","facet_id")
);
--> statement-breakpoint
CREATE TABLE "ecosystem_resource_match_tags" (
	"resource_id" uuid NOT NULL,
	"dimension" text NOT NULL,
	"slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ecosystem_resource_match_tags_resource_id_dimension_slug_pk" PRIMARY KEY("resource_id","dimension","slug")
);
--> statement-breakpoint
CREATE TABLE "ecosystem_resources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"external_id" text,
	"title" text NOT NULL,
	"summary" text,
	"category" text NOT NULL,
	"website_url" text,
	"contact_email" text,
	"source_document_id" uuid,
	"source_label" text NOT NULL,
	"trust_label" text NOT NULL,
	"next_step" text NOT NULL,
	"verification_status" "verification_status" DEFAULT 'state_reviewed' NOT NULL,
	"is_public" boolean DEFAULT true NOT NULL,
	"last_confirmed_at" timestamp with time zone,
	"published_at" timestamp with time zone DEFAULT now(),
	"archived_at" timestamp with time zone,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "resource_facets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"facet_type" text NOT NULL,
	"slug" text NOT NULL,
	"label" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "seed_import_rows" ADD COLUMN "resource_id" uuid;--> statement-breakpoint
ALTER TABLE "ecosystem_resource_facets" ADD CONSTRAINT "ecosystem_resource_facets_resource_id_ecosystem_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."ecosystem_resources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ecosystem_resource_facets" ADD CONSTRAINT "ecosystem_resource_facets_facet_id_resource_facets_id_fk" FOREIGN KEY ("facet_id") REFERENCES "public"."resource_facets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ecosystem_resource_match_tags" ADD CONSTRAINT "ecosystem_resource_match_tags_resource_id_ecosystem_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."ecosystem_resources"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ecosystem_resources" ADD CONSTRAINT "ecosystem_resources_source_document_id_source_documents_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."source_documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ecosystem_resource_facets_facet_idx" ON "ecosystem_resource_facets" USING btree ("facet_id");--> statement-breakpoint
CREATE INDEX "ecosystem_resource_match_tags_lookup_idx" ON "ecosystem_resource_match_tags" USING btree ("dimension","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "ecosystem_resources_slug_unique" ON "ecosystem_resources" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "ecosystem_resources_source_external_unique" ON "ecosystem_resources" USING btree ("source_document_id","external_id");--> statement-breakpoint
CREATE INDEX "ecosystem_resources_title_idx" ON "ecosystem_resources" USING btree ("title");--> statement-breakpoint
CREATE INDEX "ecosystem_resources_category_idx" ON "ecosystem_resources" USING btree ("category");--> statement-breakpoint
CREATE INDEX "ecosystem_resources_source_idx" ON "ecosystem_resources" USING btree ("source_document_id");--> statement-breakpoint
CREATE INDEX "ecosystem_resources_public_archive_idx" ON "ecosystem_resources" USING btree ("is_public","archived_at");--> statement-breakpoint
CREATE UNIQUE INDEX "resource_facets_type_slug_unique" ON "resource_facets" USING btree ("facet_type","slug");--> statement-breakpoint
CREATE INDEX "resource_facets_type_idx" ON "resource_facets" USING btree ("facet_type");--> statement-breakpoint
ALTER TABLE "seed_import_rows" ADD CONSTRAINT "seed_import_rows_resource_id_ecosystem_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."ecosystem_resources"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "seed_import_rows_resource_idx" ON "seed_import_rows" USING btree ("resource_id");