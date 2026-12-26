CREATE TABLE "family_books" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"parent_id" uuid NOT NULL,
	"status" text NOT NULL,
	"story_count" smallint NOT NULL,
	"original_language" text NOT NULL,
	"original_key" text NOT NULL,
	"translated_language" text,
	"translated_key" text,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "family_books_status_check" CHECK ("family_books"."status" IN ('translating', 'ready', 'failed'))
);
--> statement-breakpoint
ALTER TABLE "family_books" ADD CONSTRAINT "family_books_parent_id_parents_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."parents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "family_books_parent_id_idx" ON "family_books" USING btree ("parent_id");