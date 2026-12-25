CREATE TABLE "call_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"parent_id" uuid NOT NULL,
	"question_entry_id" uuid,
	"status" text DEFAULT 'planned' NOT NULL,
	"forecast_awkward" smallint NOT NULL,
	"forecast_joy" smallint NOT NULL,
	"actual_awkward" smallint,
	"actual_joy" smallint,
	"asked_question" boolean,
	"voice_note_key" text,
	"transcript" text,
	"story" text,
	"follow_up" text,
	"debriefed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "call_sessions_status_check" CHECK ("call_sessions"."status" IN ('planned', 'debriefed')),
	CONSTRAINT "call_sessions_forecast_check" CHECK ("call_sessions"."forecast_awkward" BETWEEN 1 AND 10 AND "call_sessions"."forecast_joy" BETWEEN 1 AND 10),
	CONSTRAINT "call_sessions_actual_check" CHECK (("call_sessions"."actual_awkward" IS NULL OR "call_sessions"."actual_awkward" BETWEEN 1 AND 10) AND ("call_sessions"."actual_joy" IS NULL OR "call_sessions"."actual_joy" BETWEEN 1 AND 10))
);
--> statement-breakpoint
ALTER TABLE "call_sessions" ADD CONSTRAINT "call_sessions_parent_id_parents_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."parents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "call_sessions" ADD CONSTRAINT "call_sessions_question_entry_id_parent_questions_id_fk" FOREIGN KEY ("question_entry_id") REFERENCES "public"."parent_questions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "call_sessions_parent_id_idx" ON "call_sessions" USING btree ("parent_id");