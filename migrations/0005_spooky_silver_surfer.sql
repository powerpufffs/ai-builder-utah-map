CREATE TABLE "company_pictures" (
	"company_id" uuid NOT NULL,
	"picture_id" uuid NOT NULL,
	"alt_text" text,
	"caption" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"verification_status" "verification_status" DEFAULT 'unverified' NOT NULL,
	"source_document_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "company_pictures_company_id_picture_id_pk" PRIMARY KEY("company_id","picture_id")
);
--> statement-breakpoint
CREATE TABLE "pictures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"storage_provider" text DEFAULT 'r2' NOT NULL,
	"bucket" text NOT NULL,
	"object_key" text NOT NULL,
	"original_filename" text,
	"content_type" text NOT NULL,
	"byte_size" integer NOT NULL,
	"width" integer,
	"height" integer,
	"uploaded_by_user_id" uuid,
	"uploaded_by_email" text,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "company_pictures" ADD CONSTRAINT "company_pictures_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_pictures" ADD CONSTRAINT "company_pictures_picture_id_pictures_id_fk" FOREIGN KEY ("picture_id") REFERENCES "public"."pictures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_pictures" ADD CONSTRAINT "company_pictures_source_document_id_source_documents_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."source_documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pictures" ADD CONSTRAINT "pictures_uploaded_by_user_id_users_id_fk" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "company_pictures_company_idx" ON "company_pictures" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "company_pictures_picture_idx" ON "company_pictures" USING btree ("picture_id");--> statement-breakpoint
CREATE INDEX "company_pictures_sort_idx" ON "company_pictures" USING btree ("company_id","sort_order");--> statement-breakpoint
CREATE INDEX "company_pictures_verification_status_idx" ON "company_pictures" USING btree ("verification_status");--> statement-breakpoint
CREATE UNIQUE INDEX "pictures_storage_object_unique" ON "pictures" USING btree ("storage_provider","bucket","object_key");--> statement-breakpoint
CREATE INDEX "pictures_uploaded_by_user_idx" ON "pictures" USING btree ("uploaded_by_user_id");--> statement-breakpoint
CREATE INDEX "pictures_created_at_idx" ON "pictures" USING btree ("created_at");