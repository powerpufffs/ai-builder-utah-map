CREATE TYPE "public"."company_submission_status" AS ENUM('pending', 'needs_info', 'approved', 'rejected', 'duplicate');--> statement-breakpoint
CREATE TYPE "public"."workspace_role" AS ENUM('owner', 'admin', 'reviewer');--> statement-breakpoint
CREATE TABLE "company_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submitted_by_user_id" uuid,
	"submitted_by_name" text,
	"submitted_by_email" text NOT NULL,
	"submitter_title" text,
	"company_name" text NOT NULL,
	"legal_name" text,
	"website_url" text,
	"linkedin_url" text,
	"description" text,
	"year_founded" integer,
	"stage_slug" text,
	"employee_band" text,
	"city" text,
	"county" text,
	"state" text DEFAULT 'UT' NOT NULL,
	"sector_slugs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"evidence" jsonb,
	"status" "company_submission_status" DEFAULT 'pending' NOT NULL,
	"reviewed_by_user_id" uuid,
	"reviewed_by_email" text,
	"reviewed_at" timestamp with time zone,
	"decision_note" text,
	"approved_company_id" uuid,
	"duplicate_company_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workspace_admins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"email" text NOT NULL,
	"name" text,
	"role" "workspace_role" DEFAULT 'reviewer' NOT NULL,
	"invited_by_user_id" uuid,
	"invited_by_email" text,
	"invited_at" timestamp with time zone DEFAULT now() NOT NULL,
	"accepted_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "company_submissions" ADD CONSTRAINT "company_submissions_submitted_by_user_id_users_id_fk" FOREIGN KEY ("submitted_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_submissions" ADD CONSTRAINT "company_submissions_reviewed_by_user_id_users_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_submissions" ADD CONSTRAINT "company_submissions_approved_company_id_companies_id_fk" FOREIGN KEY ("approved_company_id") REFERENCES "public"."companies"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_submissions" ADD CONSTRAINT "company_submissions_duplicate_company_id_companies_id_fk" FOREIGN KEY ("duplicate_company_id") REFERENCES "public"."companies"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_admins" ADD CONSTRAINT "workspace_admins_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workspace_admins" ADD CONSTRAINT "workspace_admins_invited_by_user_id_users_id_fk" FOREIGN KEY ("invited_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "company_submissions_status_idx" ON "company_submissions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "company_submissions_email_idx" ON "company_submissions" USING btree ("submitted_by_email");--> statement-breakpoint
CREATE INDEX "company_submissions_company_name_idx" ON "company_submissions" USING btree ("company_name");--> statement-breakpoint
CREATE INDEX "company_submissions_reviewed_at_idx" ON "company_submissions" USING btree ("reviewed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "workspace_admins_email_unique" ON "workspace_admins" USING btree ("email");--> statement-breakpoint
CREATE INDEX "workspace_admins_role_idx" ON "workspace_admins" USING btree ("role");--> statement-breakpoint
CREATE INDEX "workspace_admins_revoked_at_idx" ON "workspace_admins" USING btree ("revoked_at");