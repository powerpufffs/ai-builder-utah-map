CREATE TABLE "enrichment_event_candidates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"company_id" uuid NOT NULL,
	"source_candidate_id" uuid NOT NULL,
	"source_document_id" uuid,
	"proposed_event_type" "event_type" NOT NULL,
	"event_date" date,
	"date_precision" text DEFAULT 'unknown' NOT NULL,
	"title" text NOT NULL,
	"summary" text,
	"amount_usd" bigint,
	"confidence_score" integer DEFAULT 50 NOT NULL,
	"review_status" text DEFAULT 'candidate' NOT NULL,
	"dedupe_key" text NOT NULL,
	"extraction_method" text NOT NULL,
	"extracted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"promoted_event_id" uuid,
	"payload" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enrichment_queries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"company_id" uuid NOT NULL,
	"provider" text NOT NULL,
	"query" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"result_count" integer DEFAULT 0 NOT NULL,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"error" text,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enrichment_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"provider" text NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"dry_run" boolean DEFAULT false NOT NULL,
	"company_limit" integer,
	"concurrency" integer,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enrichment_source_candidates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"query_id" uuid NOT NULL,
	"company_id" uuid NOT NULL,
	"source_document_id" uuid,
	"provider" text NOT NULL,
	"url" text NOT NULL,
	"canonical_url" text NOT NULL,
	"title" text,
	"publisher" text,
	"snippet" text,
	"published_at" timestamp with time zone,
	"rank" integer DEFAULT 0 NOT NULL,
	"score" integer DEFAULT 0 NOT NULL,
	"review_status" text DEFAULT 'candidate' NOT NULL,
	"raw_payload" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "enrichment_event_candidates" ADD CONSTRAINT "enrichment_event_candidates_run_id_enrichment_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."enrichment_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrichment_event_candidates" ADD CONSTRAINT "enrichment_event_candidates_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrichment_event_candidates" ADD CONSTRAINT "enrichment_event_candidates_source_candidate_id_enrichment_source_candidates_id_fk" FOREIGN KEY ("source_candidate_id") REFERENCES "public"."enrichment_source_candidates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrichment_event_candidates" ADD CONSTRAINT "enrichment_event_candidates_source_document_id_source_documents_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."source_documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrichment_queries" ADD CONSTRAINT "enrichment_queries_run_id_enrichment_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."enrichment_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrichment_queries" ADD CONSTRAINT "enrichment_queries_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrichment_source_candidates" ADD CONSTRAINT "enrichment_source_candidates_run_id_enrichment_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."enrichment_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrichment_source_candidates" ADD CONSTRAINT "enrichment_source_candidates_query_id_enrichment_queries_id_fk" FOREIGN KEY ("query_id") REFERENCES "public"."enrichment_queries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrichment_source_candidates" ADD CONSTRAINT "enrichment_source_candidates_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrichment_source_candidates" ADD CONSTRAINT "enrichment_source_candidates_source_document_id_source_documents_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."source_documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "enrichment_event_candidates_dedupe_key_unique" ON "enrichment_event_candidates" USING btree ("dedupe_key");--> statement-breakpoint
CREATE INDEX "enrichment_event_candidates_run_idx" ON "enrichment_event_candidates" USING btree ("run_id");--> statement-breakpoint
CREATE INDEX "enrichment_event_candidates_company_idx" ON "enrichment_event_candidates" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "enrichment_event_candidates_source_candidate_idx" ON "enrichment_event_candidates" USING btree ("source_candidate_id");--> statement-breakpoint
CREATE INDEX "enrichment_event_candidates_event_date_idx" ON "enrichment_event_candidates" USING btree ("event_date");--> statement-breakpoint
CREATE INDEX "enrichment_event_candidates_event_type_idx" ON "enrichment_event_candidates" USING btree ("proposed_event_type");--> statement-breakpoint
CREATE INDEX "enrichment_event_candidates_review_status_idx" ON "enrichment_event_candidates" USING btree ("review_status");--> statement-breakpoint
CREATE UNIQUE INDEX "enrichment_queries_run_company_query_unique" ON "enrichment_queries" USING btree ("run_id","company_id","provider","query");--> statement-breakpoint
CREATE INDEX "enrichment_queries_run_idx" ON "enrichment_queries" USING btree ("run_id");--> statement-breakpoint
CREATE INDEX "enrichment_queries_company_idx" ON "enrichment_queries" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "enrichment_queries_status_idx" ON "enrichment_queries" USING btree ("status");--> statement-breakpoint
CREATE INDEX "enrichment_runs_kind_idx" ON "enrichment_runs" USING btree ("kind");--> statement-breakpoint
CREATE INDEX "enrichment_runs_provider_idx" ON "enrichment_runs" USING btree ("provider");--> statement-breakpoint
CREATE INDEX "enrichment_runs_status_idx" ON "enrichment_runs" USING btree ("status");--> statement-breakpoint
CREATE INDEX "enrichment_runs_started_at_idx" ON "enrichment_runs" USING btree ("started_at");--> statement-breakpoint
CREATE UNIQUE INDEX "enrichment_sources_company_url_provider_unique" ON "enrichment_source_candidates" USING btree ("company_id","canonical_url","provider");--> statement-breakpoint
CREATE INDEX "enrichment_sources_run_idx" ON "enrichment_source_candidates" USING btree ("run_id");--> statement-breakpoint
CREATE INDEX "enrichment_sources_query_idx" ON "enrichment_source_candidates" USING btree ("query_id");--> statement-breakpoint
CREATE INDEX "enrichment_sources_company_idx" ON "enrichment_source_candidates" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "enrichment_sources_source_document_idx" ON "enrichment_source_candidates" USING btree ("source_document_id");--> statement-breakpoint
CREATE INDEX "enrichment_sources_review_status_idx" ON "enrichment_source_candidates" USING btree ("review_status");--> statement-breakpoint
CREATE INDEX "enrichment_sources_published_at_idx" ON "enrichment_source_candidates" USING btree ("published_at");