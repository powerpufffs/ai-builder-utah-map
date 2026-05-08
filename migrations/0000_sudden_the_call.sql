CREATE TYPE "public"."change_request_status" AS ENUM('pending', 'approved', 'rejected', 'superseded');--> statement-breakpoint
CREATE TYPE "public"."claim_status" AS ENUM('pending', 'approved', 'rejected', 'revoked');--> statement-breakpoint
CREATE TYPE "public"."company_lifecycle_status" AS ENUM('unknown', 'active', 'acquired', 'ipo', 'inactive', 'closed');--> statement-breakpoint
CREATE TYPE "public"."event_type" AS ENUM('founded', 'incorporated', 'funding', 'valuation', 'product_launch', 'acquisition', 'ipo', 'shutdown', 'relocation', 'expansion', 'hiring_update', 'award', 'patent', 'other');--> statement-breakpoint
CREATE TYPE "public"."hiring_status" AS ENUM('unknown', 'hiring', 'not_hiring');--> statement-breakpoint
CREATE TYPE "public"."metric_type" AS ENUM('valuation_usd', 'employees', 'funding_total_usd', 'revenue_usd', 'users', 'jobs_open', 'other');--> statement-breakpoint
CREATE TYPE "public"."relationship_type" AS ENUM('spinout', 'founder_alumni', 'investor', 'acquirer', 'acquired_company', 'partner', 'other');--> statement-breakpoint
CREATE TYPE "public"."source_type" AS ENUM('seed_csv', 'company_site', 'linkedin', 'sec', 'form_d', 'sbir', 'usaspending', 'uspto', 'news', 'founder_submission', 'admin', 'ai_research', 'other');--> statement-breakpoint
CREATE TYPE "public"."verification_status" AS ENUM('unverified', 'pending', 'domain_verified', 'founder_confirmed', 'state_reviewed');--> statement-breakpoint
CREATE TABLE "companies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"legal_name" text,
	"normalized_website_domain" text,
	"website_url" text,
	"linkedin_url" text,
	"description" text,
	"year_founded" integer,
	"stage_id" uuid,
	"employee_band" text,
	"employee_count_min" integer,
	"employee_count_max" integer,
	"lifecycle_status" "company_lifecycle_status" DEFAULT 'active' NOT NULL,
	"hiring_status" "hiring_status" DEFAULT 'unknown' NOT NULL,
	"hiring_verified_at" timestamp with time zone,
	"hiring_expires_at" timestamp with time zone,
	"claimed_at" timestamp with time zone,
	"last_confirmed_at" timestamp with time zone,
	"verification_status" "verification_status" DEFAULT 'unverified' NOT NULL,
	"published_at" timestamp with time zone DEFAULT now(),
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "company_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"event_type" "event_type" NOT NULL,
	"event_date" date,
	"announced_at" timestamp with time zone,
	"title" text NOT NULL,
	"summary" text,
	"amount_usd" bigint,
	"confidence_score" integer DEFAULT 50 NOT NULL,
	"verification_status" "verification_status" DEFAULT 'unverified' NOT NULL,
	"payload" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "company_locations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"label" text,
	"full_address" text,
	"address_line_1" text,
	"city" text,
	"county" text,
	"state" text DEFAULT 'UT' NOT NULL,
	"postal_code" text,
	"country" text DEFAULT 'US' NOT NULL,
	"latitude" double precision,
	"longitude" double precision,
	"is_headquarters" boolean DEFAULT true NOT NULL,
	"valid_from" date,
	"valid_to" date,
	"source_document_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "company_metric_observations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"metric_type" "metric_type" NOT NULL,
	"value_numeric" bigint,
	"value_text" text,
	"observed_at" date,
	"confidence_score" integer DEFAULT 50 NOT NULL,
	"source_document_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "company_sectors" (
	"company_id" uuid NOT NULL,
	"sector_id" uuid NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "company_sectors_company_id_sector_id_pk" PRIMARY KEY("company_id","sector_id")
);
--> statement-breakpoint
CREATE TABLE "company_source_links" (
	"company_id" uuid NOT NULL,
	"source_document_id" uuid NOT NULL,
	"relation" text DEFAULT 'profile_seed' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "company_source_links_company_id_source_document_id_pk" PRIMARY KEY("company_id","source_document_id")
);
--> statement-breakpoint
CREATE TABLE "event_sources" (
	"event_id" uuid NOT NULL,
	"source_document_id" uuid NOT NULL,
	"quote" text,
	"confidence_score" integer DEFAULT 50 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "event_sources_event_id_source_document_id_pk" PRIMARY KEY("event_id","source_document_id")
);
--> statement-breakpoint
CREATE TABLE "job_postings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"title" text NOT NULL,
	"url" text,
	"location_text" text,
	"is_remote" boolean DEFAULT false NOT NULL,
	"posted_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"source_document_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"url" text NOT NULL,
	"alt_text" text,
	"asset_type" text DEFAULT 'image' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"source_document_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sectors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "source_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_type" "source_type" NOT NULL,
	"url" text,
	"title" text,
	"publisher" text,
	"published_at" timestamp with time zone,
	"retrieved_at" timestamp with time zone DEFAULT now() NOT NULL,
	"raw_hash" text,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "company_relationships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"from_company_id" uuid NOT NULL,
	"to_company_id" uuid NOT NULL,
	"relationship_type" "relationship_type" NOT NULL,
	"confidence_score" integer DEFAULT 50 NOT NULL,
	"source_document_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "people" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"full_name" text NOT NULL,
	"linkedin_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "person_company_roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"person_id" uuid NOT NULL,
	"company_id" uuid NOT NULL,
	"role_title" text,
	"role_type" text,
	"start_date" date,
	"end_date" date,
	"source_document_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "seed_import_batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_document_id" uuid,
	"source_file_name" text NOT NULL,
	"source_file_hash" text NOT NULL,
	"row_count" integer DEFAULT 0 NOT NULL,
	"imported_at" timestamp with time zone DEFAULT now() NOT NULL,
	"metadata" jsonb
);
--> statement-breakpoint
CREATE TABLE "seed_import_rows" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"batch_id" uuid NOT NULL,
	"row_number" integer NOT NULL,
	"company_id" uuid,
	"raw_row" jsonb NOT NULL,
	"normalized_row" jsonb NOT NULL,
	"row_hash" text NOT NULL,
	"imported_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "company_claims" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid,
	"user_id" uuid,
	"claimant_name" text NOT NULL,
	"claimant_email" text NOT NULL,
	"claimed_company_name" text,
	"status" "claim_status" DEFAULT 'pending' NOT NULL,
	"reviewed_by_user_id" uuid,
	"reviewed_at" timestamp with time zone,
	"evidence" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "company_memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profile_change_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"submitted_by_user_id" uuid,
	"submitted_by_email" text,
	"status" "change_request_status" DEFAULT 'pending' NOT NULL,
	"patch" jsonb NOT NULL,
	"reviewed_by_user_id" uuid,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_auth_identities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"provider" text NOT NULL,
	"provider_account_id" text NOT NULL,
	"profile" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text,
	"avatar_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verification_challenges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid,
	"user_id" uuid,
	"challenge_type" text NOT NULL,
	"target" text NOT NULL,
	"token_hash" text,
	"status" "verification_status" DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "companies" ADD CONSTRAINT "companies_stage_id_stages_id_fk" FOREIGN KEY ("stage_id") REFERENCES "public"."stages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_events" ADD CONSTRAINT "company_events_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_locations" ADD CONSTRAINT "company_locations_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_locations" ADD CONSTRAINT "company_locations_source_document_id_source_documents_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."source_documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_metric_observations" ADD CONSTRAINT "company_metric_observations_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_metric_observations" ADD CONSTRAINT "company_metric_observations_source_document_id_source_documents_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."source_documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_sectors" ADD CONSTRAINT "company_sectors_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_sectors" ADD CONSTRAINT "company_sectors_sector_id_sectors_id_fk" FOREIGN KEY ("sector_id") REFERENCES "public"."sectors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_source_links" ADD CONSTRAINT "company_source_links_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_source_links" ADD CONSTRAINT "company_source_links_source_document_id_source_documents_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."source_documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_sources" ADD CONSTRAINT "event_sources_event_id_company_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."company_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_sources" ADD CONSTRAINT "event_sources_source_document_id_source_documents_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."source_documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_postings" ADD CONSTRAINT "job_postings_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_postings" ADD CONSTRAINT "job_postings_source_document_id_source_documents_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."source_documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_source_document_id_source_documents_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."source_documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_relationships" ADD CONSTRAINT "company_relationships_from_company_id_companies_id_fk" FOREIGN KEY ("from_company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_relationships" ADD CONSTRAINT "company_relationships_to_company_id_companies_id_fk" FOREIGN KEY ("to_company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_relationships" ADD CONSTRAINT "company_relationships_source_document_id_source_documents_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."source_documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "person_company_roles" ADD CONSTRAINT "person_company_roles_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "person_company_roles" ADD CONSTRAINT "person_company_roles_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "person_company_roles" ADD CONSTRAINT "person_company_roles_source_document_id_source_documents_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."source_documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seed_import_batches" ADD CONSTRAINT "seed_import_batches_source_document_id_source_documents_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."source_documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seed_import_rows" ADD CONSTRAINT "seed_import_rows_batch_id_seed_import_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."seed_import_batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seed_import_rows" ADD CONSTRAINT "seed_import_rows_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_claims" ADD CONSTRAINT "company_claims_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_claims" ADD CONSTRAINT "company_claims_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_claims" ADD CONSTRAINT "company_claims_reviewed_by_user_id_users_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_memberships" ADD CONSTRAINT "company_memberships_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_memberships" ADD CONSTRAINT "company_memberships_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_change_requests" ADD CONSTRAINT "profile_change_requests_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_change_requests" ADD CONSTRAINT "profile_change_requests_submitted_by_user_id_users_id_fk" FOREIGN KEY ("submitted_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_change_requests" ADD CONSTRAINT "profile_change_requests_reviewed_by_user_id_users_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_auth_identities" ADD CONSTRAINT "user_auth_identities_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_challenges" ADD CONSTRAINT "verification_challenges_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_challenges" ADD CONSTRAINT "verification_challenges_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "companies_slug_unique" ON "companies" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "companies_normalized_website_domain_unique" ON "companies" USING btree ("normalized_website_domain");--> statement-breakpoint
CREATE INDEX "companies_name_idx" ON "companies" USING btree ("name");--> statement-breakpoint
CREATE INDEX "companies_stage_idx" ON "companies" USING btree ("stage_id");--> statement-breakpoint
CREATE INDEX "companies_lifecycle_status_idx" ON "companies" USING btree ("lifecycle_status");--> statement-breakpoint
CREATE INDEX "companies_hiring_status_idx" ON "companies" USING btree ("hiring_status");--> statement-breakpoint
CREATE INDEX "company_events_company_idx" ON "company_events" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "company_events_type_idx" ON "company_events" USING btree ("event_type");--> statement-breakpoint
CREATE INDEX "company_events_date_idx" ON "company_events" USING btree ("event_date");--> statement-breakpoint
CREATE UNIQUE INDEX "company_locations_company_full_address_unique" ON "company_locations" USING btree ("company_id","full_address");--> statement-breakpoint
CREATE INDEX "company_locations_company_idx" ON "company_locations" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "company_locations_city_idx" ON "company_locations" USING btree ("city");--> statement-breakpoint
CREATE INDEX "company_locations_county_idx" ON "company_locations" USING btree ("county");--> statement-breakpoint
CREATE INDEX "company_locations_coordinates_idx" ON "company_locations" USING btree ("latitude","longitude");--> statement-breakpoint
CREATE INDEX "company_metric_observations_company_idx" ON "company_metric_observations" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "company_metric_observations_type_idx" ON "company_metric_observations" USING btree ("metric_type");--> statement-breakpoint
CREATE INDEX "company_metric_observations_observed_at_idx" ON "company_metric_observations" USING btree ("observed_at");--> statement-breakpoint
CREATE INDEX "company_sectors_sector_idx" ON "company_sectors" USING btree ("sector_id");--> statement-breakpoint
CREATE INDEX "company_source_links_source_idx" ON "company_source_links" USING btree ("source_document_id");--> statement-breakpoint
CREATE INDEX "event_sources_source_idx" ON "event_sources" USING btree ("source_document_id");--> statement-breakpoint
CREATE INDEX "job_postings_company_idx" ON "job_postings" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "job_postings_expires_at_idx" ON "job_postings" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "media_assets_company_idx" ON "media_assets" USING btree ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "sectors_slug_unique" ON "sectors" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "source_documents_raw_hash_unique" ON "source_documents" USING btree ("raw_hash");--> statement-breakpoint
CREATE INDEX "source_documents_source_type_idx" ON "source_documents" USING btree ("source_type");--> statement-breakpoint
CREATE INDEX "source_documents_published_at_idx" ON "source_documents" USING btree ("published_at");--> statement-breakpoint
CREATE UNIQUE INDEX "stages_slug_unique" ON "stages" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "company_relationships_from_idx" ON "company_relationships" USING btree ("from_company_id");--> statement-breakpoint
CREATE INDEX "company_relationships_to_idx" ON "company_relationships" USING btree ("to_company_id");--> statement-breakpoint
CREATE INDEX "company_relationships_type_idx" ON "company_relationships" USING btree ("relationship_type");--> statement-breakpoint
CREATE UNIQUE INDEX "people_slug_unique" ON "people" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "person_company_roles_person_idx" ON "person_company_roles" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "person_company_roles_company_idx" ON "person_company_roles" USING btree ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "seed_import_batches_file_hash_unique" ON "seed_import_batches" USING btree ("source_file_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "seed_import_rows_batch_row_unique" ON "seed_import_rows" USING btree ("batch_id","row_number");--> statement-breakpoint
CREATE INDEX "seed_import_rows_batch_hash_idx" ON "seed_import_rows" USING btree ("batch_id","row_hash");--> statement-breakpoint
CREATE INDEX "seed_import_rows_company_idx" ON "seed_import_rows" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "company_claims_company_idx" ON "company_claims" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "company_claims_status_idx" ON "company_claims" USING btree ("status");--> statement-breakpoint
CREATE INDEX "company_claims_email_idx" ON "company_claims" USING btree ("claimant_email");--> statement-breakpoint
CREATE UNIQUE INDEX "company_memberships_company_user_unique" ON "company_memberships" USING btree ("company_id","user_id");--> statement-breakpoint
CREATE INDEX "company_memberships_user_idx" ON "company_memberships" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "profile_change_requests_company_idx" ON "profile_change_requests" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "profile_change_requests_status_idx" ON "profile_change_requests" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "user_auth_identities_provider_unique" ON "user_auth_identities" USING btree ("provider","provider_account_id");--> statement-breakpoint
CREATE INDEX "user_auth_identities_user_idx" ON "user_auth_identities" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_unique" ON "users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "verification_challenges_company_idx" ON "verification_challenges" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "verification_challenges_user_idx" ON "verification_challenges" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "verification_challenges_status_idx" ON "verification_challenges" USING btree ("status");