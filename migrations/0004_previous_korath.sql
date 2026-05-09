ALTER TABLE "company_locations" ADD COLUMN "geocode_status" text DEFAULT 'unprocessed' NOT NULL;--> statement-breakpoint
ALTER TABLE "company_locations" ADD COLUMN "geocode_provider" text;--> statement-breakpoint
ALTER TABLE "company_locations" ADD COLUMN "geocode_provider_id" text;--> statement-breakpoint
ALTER TABLE "company_locations" ADD COLUMN "geocode_precision" text;--> statement-breakpoint
ALTER TABLE "company_locations" ADD COLUMN "geocode_score" integer;--> statement-breakpoint
ALTER TABLE "company_locations" ADD COLUMN "geocode_locator" text;--> statement-breakpoint
ALTER TABLE "company_locations" ADD COLUMN "geocode_match_address" text;--> statement-breakpoint
ALTER TABLE "company_locations" ADD COLUMN "geocode_input" text;--> statement-breakpoint
ALTER TABLE "company_locations" ADD COLUMN "geocode_source_url" text;--> statement-breakpoint
ALTER TABLE "company_locations" ADD COLUMN "geocode_payload" jsonb;--> statement-breakpoint
ALTER TABLE "company_locations" ADD COLUMN "geocoded_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "company_locations_geocode_status_idx" ON "company_locations" USING btree ("geocode_status");