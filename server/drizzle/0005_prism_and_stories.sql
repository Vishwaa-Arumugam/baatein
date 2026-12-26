CREATE TABLE "stories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"parent_id" uuid NOT NULL,
	"source" text NOT NULL,
	"call_id" uuid,
	"title" text,
	"text" text NOT NULL,
	"language" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "stories_source_check" CHECK ("stories"."source" IN ('check-in', 'dictated'))
);
--> statement-breakpoint
ALTER TABLE "call_sessions" ADD COLUMN "mood" text;--> statement-breakpoint
ALTER TABLE "call_sessions" ADD COLUMN "keep_story" boolean;--> statement-breakpoint
ALTER TABLE "stories" ADD CONSTRAINT "stories_parent_id_parents_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."parents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stories" ADD CONSTRAINT "stories_call_id_call_sessions_id_fk" FOREIGN KEY ("call_id") REFERENCES "public"."call_sessions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "stories_parent_id_idx" ON "stories" USING btree ("parent_id");