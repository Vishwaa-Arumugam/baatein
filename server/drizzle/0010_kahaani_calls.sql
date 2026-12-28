CREATE TABLE "kahaani_calls" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"parent_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"status" text DEFAULT 'waiting' NOT NULL,
	"interaction_id" text,
	"story_id" uuid,
	"follow_up" text,
	"finished_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kahaani_calls_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "kahaani_calls_status_check" CHECK ("kahaani_calls"."status" IN ('waiting', 'done'))
);
--> statement-breakpoint
ALTER TABLE "stories" DROP CONSTRAINT "stories_source_check";--> statement-breakpoint
ALTER TABLE "kahaani_calls" ADD CONSTRAINT "kahaani_calls_parent_id_parents_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."parents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kahaani_calls" ADD CONSTRAINT "kahaani_calls_story_id_stories_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."stories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "kahaani_calls_parent_id_idx" ON "kahaani_calls" USING btree ("parent_id");--> statement-breakpoint
ALTER TABLE "stories" ADD CONSTRAINT "stories_source_check" CHECK ("stories"."source" IN ('check-in', 'dictated', 'photo', 'kahaani'));